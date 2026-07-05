import { NextRequest, NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
import { execFile } from 'child_process'
import { writeFile, readFile, unlink, mkdir } from 'fs/promises'
import { join } from 'path'
import { randomUUID } from 'crypto'
import { existsSync } from 'fs'

const TEMPLATE_PATH = '/home/z/my-project/upload/MAPA MODELO.docx'
const SCRIPT_PATH = '/home/z/my-project/scripts/generate_mapa.py'
const TMP_DIR = '/home/z/my-project/tmp'

export async function POST(request: NextRequest) {
  try {
    // Ensure tmp dir exists
    if (!existsSync(TMP_DIR)) {
      await mkdir(TMP_DIR, { recursive: true })
    }

    const body = await request.json()

    // Write JSON data to temp file
    const jsonId = randomUUID()
    const jsonPath = join(TMP_DIR, `${jsonId}.json`)
    const outputId = randomUUID()
    const outputPath = join(TMP_DIR, `${outputId}.docx`)

    await writeFile(jsonPath, JSON.stringify(body), 'utf-8')

    // Call Python script to generate DOCX
    const result = await new Promise<{ stdout: string; stderr: string }>((resolve, reject) => {
      execFile(
        '/home/z/.venv/bin/python3',
        [SCRIPT_PATH, TEMPLATE_PATH, outputPath, jsonPath],
        { timeout: 30000, maxBuffer: 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            reject(new Error(stderr || error.message))
          } else {
            resolve({ stdout, stderr })
          }
        }
      )
    })

    // Read generated file
    const docxBuffer = await readFile(outputPath)

    // Cleanup temp files
    try {
      await unlink(jsonPath)
      await unlink(outputPath)
    } catch {
      // Ignore cleanup errors
    }

    return new NextResponse(docxBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition': `attachment; filename="MAPA_MODELO_preenchido.docx"`,
      },
    })
  } catch (error: any) {
    console.error('DOCX generation error:', error)
    return NextResponse.json(
      { error: error.message || 'Erro ao gerar o documento' },
      { status: 500 }
    )
  }
}
