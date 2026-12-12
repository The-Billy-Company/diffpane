// Copyright (c) 2026 The Billy Company
mod files;
#[cfg(test)]
mod tests;

use std::{
    future::Future,
    io,
    net::{Ipv4Addr, TcpListener},
    path::PathBuf,
    pin::Pin,
    sync::Arc,
};

use axum::{
    Extension, Router,
    body::Body,
    extract::{Path, State},
    http::{HeaderMap, HeaderValue, Method, StatusCode, header},
    response::Response,
    routing::get,
};
use serde::Deserialize;
use tauri::async_runtime::{self, JoinHandle};
use tokio::io::AsyncReadExt;
use tokio_util::io::ReaderStream;

type MediaResolution = Pin<Box<dyn Future<Output = Result<MediaFile, String>> + Send>>;
type MediaResolver = dyn Fn(Resource, String, String, String) -> MediaResolution + Send + Sync;

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Resource {
    Media,
    Preview,
}

#[derive(Deserialize)]
pub(crate) struct MediaFile {
    root: PathBuf,
    path: PathBuf,
    #[serde(rename = "type")]
    mime: String,
}

struct MediaState {
    authority: HeaderValue,
    app_origin: HeaderValue,
    preview_policy: HeaderValue,
    resolve: Box<MediaResolver>,
}

pub(crate) struct MediaServer {
    origin: String,
    server: JoinHandle<()>,
}

impl MediaServer {
    pub(crate) fn start<F, Fut>(app_origin: &str, resolve: F) -> io::Result<Self>
    where
        F: Fn(Resource, String, String, String) -> Fut + Send + Sync + 'static,
        Fut: Future<Output = Result<MediaFile, String>> + Send + 'static,
    {
        let listener = TcpListener::bind((Ipv4Addr::LOCALHOST, 0))?;
        listener.set_nonblocking(true)?;
        let authority = listener.local_addr()?.to_string();
        let origin = format!("http://{authority}");
        let state = Arc::new(MediaState {
            authority: HeaderValue::try_from(authority).map_err(io::Error::other)?,
            app_origin: HeaderValue::try_from(app_origin).map_err(io::Error::other)?,
            preview_policy: HeaderValue::try_from(format!(
                "sandbox allow-scripts; default-src 'none'; \
                 script-src 'unsafe-inline' 'wasm-unsafe-eval' {origin} https: blob: data:; \
                 style-src 'unsafe-inline' {origin} https: data:; \
                 img-src {origin} https: blob: data:; font-src {origin} https: blob: data:; \
                 media-src {origin} https: blob: data:; connect-src {origin} https: blob: data:; \
                 worker-src blob:; form-action 'none'"
            ))
            .map_err(io::Error::other)?,
            resolve: Box::new(move |kind, window, token, path| {
                Box::pin(resolve(kind, window, token, path))
            }),
        });
        let router = Router::new()
            .route(
                "/media/{window}/{token}/{file}",
                get(read_media).layer(Extension(Resource::Media)),
            )
            .route(
                "/preview/{window}/{token}/{*file}",
                get(read_media).layer(Extension(Resource::Preview)),
            )
            .with_state(state);
        let server = async_runtime::spawn(async move {
            if let Ok(listener) = tokio::net::TcpListener::from_std(listener) {
                let _ = axum::serve(listener, router).await;
            }
        });
        Ok(Self { origin, server })
    }

    pub(crate) fn origin(&self) -> &str {
        &self.origin
    }
}

pub(crate) fn preview_url(origin: &str, window: &str, url: &tauri::Url) -> bool {
    if url.origin().ascii_serialization() != origin
        || !url.username().is_empty()
        || url.password().is_some()
    {
        return false;
    }
    let Some((label, path)) = url
        .path()
        .strip_prefix("/preview/")
        .and_then(|path| path.split_once('/'))
    else {
        return false;
    };
    let Some((token, file)) = path.split_once('/') else {
        return false;
    };
    label == window
        && uuid_token(token)
        && file.rsplit_once('.').is_some_and(|(_, ext)| {
            ext.eq_ignore_ascii_case("html") || ext.eq_ignore_ascii_case("htm")
        })
}

impl Drop for MediaServer {
    fn drop(&mut self) {
        self.server.abort();
    }
}

async fn read_media(
    State(state): State<Arc<MediaState>>,
    Extension(kind): Extension<Resource>,
    Path((window, token, path)): Path<(String, String, String)>,
    method: Method,
    headers: HeaderMap,
) -> Result<Response, StatusCode> {
    // A sandboxed HTML document has an opaque origin. Only the preview route
    // accepts it, with a distinct token revoked when the frame closes.
    let preview = kind == Resource::Preview;
    let origin = headers.get(header::ORIGIN);
    if headers.get(header::HOST) != Some(&state.authority)
        || origin.is_some_and(|value| value != state.app_origin && !(preview && value == "null"))
        || !window.starts_with("workspace-")
        || !uuid_token(&token)
    {
        return Err(StatusCode::FORBIDDEN);
    }
    let file = (state.resolve)(kind, window, token, path)
        .await
        .map_err(|_| StatusCode::FORBIDDEN)?;
    let cors_origin = if preview && origin != Some(&state.app_origin) {
        HeaderValue::from_static("null")
    } else {
        state.app_origin.clone()
    };
    let response = Response::builder()
        .header(header::CACHE_CONTROL, "no-store")
        .header(header::REFERRER_POLICY, "no-referrer")
        .header(header::X_CONTENT_TYPE_OPTIONS, "nosniff")
        .header(header::ACCESS_CONTROL_ALLOW_ORIGIN, cors_origin);
    if preview && file.mime == "text/html" {
        // Never send workspace HTML into an app-owned browsing context. Only
        // this fixed frame loads over HTTP, with an independent sandbox policy.
        const FRAME: &str = include_str!("../../../app/renderer/editor/html/frame.html");
        return response
            .header(header::CONTENT_TYPE, "text/html; charset=utf-8")
            .header(
                header::CONTENT_SECURITY_POLICY,
                state.preview_policy.clone(),
            )
            .header(header::CONTENT_LENGTH, FRAME.len())
            .body(if method == Method::HEAD {
                Body::empty()
            } else {
                Body::from(FRAME)
            })
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR);
    }
    if !["audio/", "video/", "image/"]
        .iter()
        .any(|kind| file.mime.starts_with(kind))
        && !(preview
            && matches!(
                file.mime.as_str(),
                "text/javascript"
                    | "text/css"
                    | "application/json"
                    | "application/wasm"
                    | "font/woff"
                    | "font/woff2"
                    | "font/ttf"
                    | "font/otf"
                    | "text/vtt"
            ))
    {
        return Err(StatusCode::FORBIDDEN);
    }
    let mime = HeaderValue::try_from(&file.mime).map_err(|_| StatusCode::FORBIDDEN)?;
    let (mut descriptor, size) = files::open(file.root, file.path, preview).await?;
    let mut response = response
        .header(header::CONTENT_TYPE, mime)
        .header(header::ACCEPT_RANGES, "bytes")
        .header(
            header::CONTENT_SECURITY_POLICY,
            "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        );

    let (start, length) = if let Some(range) = headers.get(header::RANGE) {
        let Some((start, end)) = range
            .to_str()
            .ok()
            .and_then(|range| files::range(range, size))
        else {
            return response
                .status(StatusCode::RANGE_NOT_SATISFIABLE)
                .header(header::CONTENT_RANGE, format!("bytes */{size}"))
                .body(Body::empty())
                .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR);
        };
        response = response
            .status(StatusCode::PARTIAL_CONTENT)
            .header(header::CONTENT_RANGE, format!("bytes {start}-{end}/{size}"));
        (start, end - start + 1)
    } else {
        (0, size)
    };
    let body = if method == Method::HEAD || length == 0 {
        Body::empty()
    } else {
        files::seek(&mut descriptor, start).await?;
        Body::from_stream(ReaderStream::new(descriptor.take(length)))
    };
    response
        .header(header::CONTENT_LENGTH, length)
        .body(body)
        .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)
}

fn uuid_token(token: &str) -> bool {
    token.len() == 36
        && token.as_bytes().iter().enumerate().all(|(index, byte)| {
            if [8, 13, 18, 23].contains(&index) {
                *byte == b'-'
            } else {
                byte.is_ascii_hexdigit()
            }
        })
}
