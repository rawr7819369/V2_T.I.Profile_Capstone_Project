# T.I.Pro-File Local Scan Agent

The Scan Agent is an optional Node.js process on the workstation connected to a scanner. The web app talks to it over loopback, receives page files in the browser, and hands them to the existing shared page composer. The agent has no Supabase credentials, does not upload documents, and does not keep a scan archive.

## Run in simulated mode

Requirements: Node.js 20 or newer. From the repository root in PowerShell:

```powershell
$env:SCAN_AGENT_ALLOWED_ORIGINS = "http://localhost:5173"
npm --prefix .\scan-agent start
```

Simulated scanning is the default and needs no printer, scanner, or extra package install. The token is generated in memory at agent startup by `createPairingToken()` in `scan-agent/src/pairingToken.js`, called from `scan-agent/src/index.js`. When no `SCAN_AGENT_PAIRING_TOKEN` environment variable is set, it creates a cryptographically random 32-byte token encoded as base64url. It is not written to a config file or database.

Run the agent in a visible, interactive VS Code terminal or PowerShell window:

```powershell
npm --prefix .\scan-agent start
```

After the agent successfully starts listening, copy the line beginning **`[Scan Agent] One-time pairing token:`** from that terminal. The next line tells you where to enter it. If the agent is launched by a service, task runner, or redirected process with no interactive terminal, it deliberately does not print the generated secret into captured output; run it in a visible terminal to retrieve it. Do not redirect or save the startup output.

In the web app, open **Staff → Scan Hardcopy** (`/staff/scan`) or **Admin → Scanned Document** (`/admin/scanned`). Select **Scanner (local agent)** in **Input method**, paste the token into **Pairing token**, then choose **Pair / check scanners**. The app stores the entered token in the current tab's `sessionStorage` only; it is not saved in application files, local storage, or Supabase.

If you explicitly set `SCAN_AGENT_PAIRING_TOKEN`, the agent does not echo that configured secret. Enter the exact value you supplied through the workstation environment. Avoid putting the value in command history or shared terminals; `.env` files under the repository are ignored by Git, but environment variables are preferred.

The default app origins are `http://localhost:5173` and `http://127.0.0.1:5173`. Configure `SCAN_AGENT_ALLOWED_ORIGINS` as a comma-separated list of exact origins (scheme, host, and port), matching the origin shown in the browser. Do not add a path or trailing slash. Restart the agent after changing configuration.
The web client accepts only a loopback agent URL (`127.0.0.1`, `localhost`, or `::1`) so a pairing token is never sent to a remote host.

The simulated driver returns a generated two-page PDF. The web composer expands it into page previews; the user can reorder, rotate, or delete pages before creating the final PDF. The final PDF uses the normal OCR, progress, and duplicate-check flow and the existing file/page limits.

## Configuration

| Variable | Default | Purpose |
|---|---|---|
| `SCAN_AGENT_PORT` | `8765` | Local port. The process always binds to `127.0.0.1`, never to a LAN interface. |
| `SCAN_AGENT_ALLOWED_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Exact browser origins permitted by CORS. |
| `SCAN_AGENT_PAIRING_TOKEN` | Random per process | Optional pairing token of at least 24 characters. If unset, a random token is generated and printed once at startup. |
| `SCAN_AGENT_DRIVER` | `simulated` | `simulated`, `naps2`, or `escl`. |
| `VITE_SCAN_AGENT_URL` | `http://127.0.0.1:8765` | Optional web-app URL override, set before starting the Vite app. |
| `SCAN_AGENT_TLS_CERT` / `SCAN_AGENT_TLS_KEY` | unset | Set both to enable HTTPS on the loopback agent. Certificate must be trusted by the workstation browser and include `127.0.0.1` in its SAN. |

Never commit a pairing token or TLS private key. `.env` and `scan-agent/.env*` are Git-ignored; the agent does not read or write a token file. The generated token exists in agent memory and the interactive terminal output, then in the browser tab's session storage after pairing. It is sent only in an `Authorization: Bearer` header, not a URL. `/health` is tokenless so the app can detect an installed agent; scanner listing, scanning, and cancellation require the token.

## Browser permission and HTTP/HTTPS

The browser may show a local-network permission prompt when this app first contacts `127.0.0.1`. Prompt wording and timing vary by Chrome version and policy. Allow access for the app origin to use the local scanner. If access was denied, change the site's Local network access permission in Chrome site settings and retry. The agent responds to the browser's private-network CORS preflight, but it cannot grant or bypass a browser permission.

An app served from `http://localhost` can normally use the default local HTTP agent. When the app is served over HTTPS, some browser versions or policies may block an HTTP local request as mixed content or require additional local-network permission. The app shows a setup error rather than bypassing those protections. To use it in that situation, configure both agent TLS variables, trust the local certificate in the browser, and set `VITE_SCAN_AGENT_URL=https://127.0.0.1:8765` before starting/rebuilding the web app. Never dismiss a certificate warning as a workaround. A local certificate must be issued for the exact loopback address in the URL.

## Driver selection

### Simulated (implemented and tested without hardware)

Default driver. It generates sample PDF pages locally and does not invoke a device or write scan files.

### NAPS2 CLI (implemented, untested with a real scanner)

Install NAPS2 separately on the scanning workstation. This adapter invokes `NAPS2.Console.exe` on Windows (or `naps2.console` elsewhere) without a shell, stores its temporary PDF in the operating-system temp directory, and removes that directory after success or failure.

PowerShell example for a Windows WIA device:

```powershell
$env:SCAN_AGENT_ALLOWED_ORIGINS = "http://localhost:5173"
$env:SCAN_AGENT_DRIVER = "naps2"
$env:SCAN_AGENT_ENABLE_NAPS2 = "true"
$env:SCAN_NAPS2_DRIVER = "wia"
npm --prefix .\scan-agent start
```

Use `SCAN_NAPS2_DRIVER=twain` to try the TWAIN backend. If the executable is not on `PATH`, set `SCAN_NAPS2_EXECUTABLE` to its full path. The adapter maps flatbed to NAPS2 `glass`, simplex ADF to `feeder`, and duplex ADF to `duplex`; it passes the selected DPI, bit depth, and paper size. Device names and settings vary by scanner and driver. NAPS2/WIA/TWAIN operation has **not** been verified against physical hardware.

The current NAPS2 CLI device-list output does not provide verified per-device capabilities. By default the adapter reports conservative capabilities (flatbed, 300 DPI, grayscale, A4, no duplex). Configure known capabilities by exact device name with `SCAN_NAPS2_DEVICE_CAPABILITIES`; use only choices confirmed for that scanner:

```powershell
$env:SCAN_NAPS2_DEVICE_CAPABILITIES = '{"Office Scanner":{"sources":["flatbed","adf"],"resolutions":[200,300,600],"colorModes":["color","gray","bw"],"paperSizes":["auto","a4","letter"],"duplex":true}}'
```

The web page uses this metadata to offer only supported choices, and the agent rejects scan requests that do not match the selected device's advertised capabilities.

### eSCL/AirScan (experimental, untested with a real scanner)

This adapter uses explicitly configured eSCL device URLs; it does not perform mDNS discovery. Only private-network, link-local, loopback, or `.local` device hosts are accepted. The optional `capabilities` object in each device entry is returned by `/devices`; when omitted, conservative flatbed/300-DPI/grayscale/A4/no-duplex capabilities are reported. Set the device list and any confirmed capability values in the agent process, not in browser input:

```powershell
$env:SCAN_AGENT_DRIVER = "escl"
$env:SCAN_AGENT_ENABLE_ESCL = "true"
$env:SCAN_ESCL_DEVICES = '[{"id":"office-scanner","name":"Office scanner","url":"http://192.168.1.50","capabilities":{"sources":["flatbed","adf"],"resolutions":[200,300,600],"colorModes":["color","gray","bw"],"paperSizes":["auto","a4","letter"],"duplex":true}}]'
npm --prefix .\scan-agent start
```

The adapter checks `ScannerStatus`, submits a ScanJob using the requested source/resolution/color/paper settings, and retrieves its page documents. The eSCL standard and vendor support differ; this implementation is **experimental and untested** with any real scanner. It is not a substitute for validating a particular scanner's capabilities, job lifecycle, authentication, and cancellation behavior.

## Local API and errors

All endpoints require an exact allowed `Origin`; browser control endpoints additionally require the pairing token. Responses use JSON errors shaped as:

```json
{
  "error": {
    "code": "SCANNER_OFFLINE",
    "message": "The selected scanner is offline or unavailable."
  }
}
```

- `GET /health` — tokenless process health and active driver name.
- `GET /devices` — paired list of available devices, each with `capabilities.sources`, `resolutions`, `colorModes`, `paperSizes`, and `duplex`.
- `POST /scan` — paired scan request (`deviceId`, `dpi`, `colorMode`, `source`, `duplex`, `paperSize`); returns page files to the browser as base64 JSON.
- `POST /cancel` — paired cancellation request.

The agent rejects invalid scan settings, unsupported origins, missing/invalid tokens, empty results, more than 300 pages, and scan output over 50 MiB. It binds only to `127.0.0.1`. The web UI keeps the scanner optional: the add-file source remains available when the agent or device is offline.

## Security boundaries

- The agent accepts only configured web origins and does not enable wildcard CORS.
- The process binds only to IPv4 loopback; it is not exposed as a network service.
- A random pairing token is required for device enumeration and all scanner controls.
- Scanner IDs must come from the agent's device list; browser requests cannot provide arbitrary network URLs.
- NAPS2 output is temporary and deleted. eSCL pages are returned in memory. The agent has no application database or cloud credentials.
- A pairing token is a local access control, not protection against malware already running as the same workstation user. Use a unique token when configuring it manually and stop the agent when not scanning.

## Manual tests when hardware is available

These are not claimed as passed; run them with a test scanner and sample, non-sensitive pages.

### NAPS2 / WIA and TWAIN

1. Test WIA and TWAIN separately; confirm device list names match the intended device.
2. Scan one flatbed page at 150, 300, and 600 DPI in color, gray, and black-and-white.
3. Scan a multi-page ADF batch in simplex and duplex; check page order, orientation, paper size, and both sides.
4. Test no paper, cover open, disconnected cable, unsupported paper size, and a busy scanner; confirm friendly errors and a usable retry.
5. Cancel a long feeder scan; verify the child process stops and temporary output is removed.
6. Confirm the returned PDF opens in the composer, can be reordered/rotated/deleted, stays under the common limit, and proceeds through OCR and duplicate detection.

### eSCL/AirScan

1. Test each configured scanner URL while online and offline; verify status is accurate and no unconfigured host can be selected.
2. Check scanner support for flatbed, simplex/duplex feeder, color modes, DPI, and A4/Letter/Legal; unsupported settings must show an error, not silently change.
3. Verify multi-page job completion, ordering, image format, large batches, and cancellation on that model's ScanJob endpoint.
4. Test network timeout, scanner reboot, unsupported setting response, and any device authentication/TLS requirements.
5. Repeat composer, OCR, duplicate, retry, and cleanup tests from the NAPS2 list.

Model-dependent behavior includes available drivers, device identifiers, DPI limits, paper sizes, duplex feeder semantics, color modes, page timing, feeder jams, firmware job URLs, HTTP/TLS authentication, and cancellation reliability. The simulated agent and add-file source can be tested now without physical scanner hardware.
