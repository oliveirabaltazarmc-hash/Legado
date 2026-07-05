import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
import { execFile } from 'child_process'
import { writeFile, readFile, unlink, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { existsSync } from 'fs'

const SCRIPT_PATH = '/home/z/my-project/scripts/extract_pdf.py'
const TMP_DIR = '/home/z/my-project/tmp'

export async function POST(request: NextRequest) {
  try {
    if (!existsSync(TMP_DIR)) {
      await mkdir(TMP_DIR, { recursive: true })
    }

    const formData = await request.formData()
    const file = formData.get('file') as File | null

    if (!file) {
      return NextResponse.json({ error: 'Nenhum ficheiro enviado' }, { status: 400 })
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      return NextResponse.json({ error: 'Apenas ficheiros PDF são aceites' }, { status: 400 })
    }

    // Save uploaded PDF to temp file
    const pdfId = randomUUID()
    const pdfPath = join(TMP_DIR, `${pdfId}.pdf`)
    const jsonPath = join(TMP_DIR, `${pdfId}.json`)

    const bytes = await file.arrayBuffer()
    await writeFile(pdfPath, Buffer.from(bytes))

    // Run extraction script
    const result = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
      execFile(
        '/home/z/.venv/bin/python3',
        [SCRIPT_PATH, pdfPath, jsonPath],
        { timeout: 60000, maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            reject(new Error(stderr || error.message))
          } else {
            resolve({ stdout, stderr })
          }
        }
      )
    })

    // Read extracted JSON
    const jsonBuffer = await readFile(jsonPath, 'utf-8')
    const data = JSON.parse(jsonBuffer)

    // Cleanup temp files
    try {
      await unlink(pdfPath)
      await unlink(jsonPath)
    } catch {
      // Ignore cleanup errors
    }

    return NextResponse.json({ success: true, data })
  } catch (error: any) {
    console.error('PDF extraction error:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao extrair dados do PDF' },
      { status: 500 }
    )
  }
}
