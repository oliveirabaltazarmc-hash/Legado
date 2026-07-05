import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const { execFile } = await import('child_process')
    const path = await import('path')

    const scriptsDir = path.join(process.cwd(), 'scripts')

    return new Promise<NextResponse>((resolve) => {
      execFile(
        '/home/z/.venv/bin/python3',
        ['-c', `
import sys, json
sys.path.insert(0, '${scriptsDir.replace(/'/g, "\\'")}')
from actos_codigos import get_actos_list_for_frontend, GRUPO_NOMES
result = {
  "actos": get_actos_list_for_frontend(),
  "grupos": GRUPO_NOMES
}
print(json.dumps(result, ensure_ascii=False))
`],
        { timeout: 10000, maxBuffer: 1024 * 1024 },
        (error, stdout) => {
          if (error) {
            console.error('Error fetching actos:', error)
            resolve(NextResponse.json({ error: 'Failed to load actos' }, { status: 500 }))
            return
          }
          try {
            const data = JSON.parse(stdout.trim())
            resolve(NextResponse.json(data))
          } catch {
            resolve(NextResponse.json({ error: 'Invalid response' }, { status: 500 }))
          }
        }
      )
    })
  } catch (error) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
