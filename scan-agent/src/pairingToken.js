import { randomBytes } from 'node:crypto'

export function createPairingToken(configuredToken) {
  const token = configuredToken || randomBytes(32).toString('base64url')
  if (token.length < 24) {
    throw new Error('SCAN_AGENT_PAIRING_TOKEN must contain at least 24 characters.')
  }
  return {
    token,
    generated: !configuredToken,
  }
}

export function writePairingInstructions({ token, generated, output }) {
  const instructions =
    'Enter it in Scan source > Scanner (local agent) > Pairing token on /staff/scan or /admin/scanned, then choose Pair / check scanners.'

  if (!generated) {
    output.write(
      `[Scan Agent] A pairing token is configured in SCAN_AGENT_PAIRING_TOKEN. ${instructions}\n`,
    )
    return
  }

  if (!output.isTTY) {
    output.write(
      '[Scan Agent] The one-time pairing token was not displayed because this is not an interactive terminal. Run npm start in a visible terminal to display it.\n',
    )
    return
  }

  output.write(`[Scan Agent] One-time pairing token: ${token}\n`)
  output.write(`[Scan Agent] ${instructions}\n`)
  output.write('[Scan Agent] This token is shown only in this interactive terminal; do not redirect or save this output.\n')
}
