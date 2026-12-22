import { toFdx } from './fdx';
import { toFountain } from './fountain';
import { buildPdf } from './pdf';
import type { Script } from './types';

export type ExportFormat = 'pdf' | 'fountain' | 'fdx';

interface FormatSpec {
  label: string;
  note: string;
  extension: string;
  mime: string;
}

export const FORMATS: Record<ExportFormat, FormatSpec> = {
  pdf: {
    label: 'PDF',
    note: 'For reading and sending',
    extension: '.pdf',
    mime: 'application/pdf',
  },
  fountain: {
    label: 'Fountain',
    note: 'Plain text, opens anywhere',
    extension: '.fountain',
    mime: 'text/plain',
  },
  fdx: {
    label: 'Final Draft',
    note: 'For Final Draft and friends',
    extension: '.fdx',
    mime: 'application/xml',
  },
};

interface SavePicker {
  showSaveFilePicker?: (options?: unknown) => Promise<FileSystemFileHandle>;
}

export interface ExportResult {
  name: string;
  /** False when the browser blocked opening the result in a new tab. */
  opened: boolean;
}

function baseName(script: Script): string {
  return script.title.trim().replace(/[^\w\s-]/g, '').trim() || 'Untitled';
}

async function blobFor(script: Script, format: ExportFormat): Promise<Blob> {
  const { mime } = FORMATS[format];
  if (format === 'pdf') return (await buildPdf(script)).output('blob');
  const text = format === 'fountain' ? toFountain(script) : toFdx(script);
  return new Blob([text], { type: mime });
}

/** Writes the script where the user chooses; a PDF also opens for a look. */
export async function exportScript(
  script: Script,
  format: ExportFormat,
): Promise<ExportResult> {
  const spec = FORMATS[format];
  const blob = await blobFor(script, format);
  const name = `${baseName(script)}${spec.extension}`;
  const picker = (window as unknown as SavePicker).showSaveFilePicker;

  if (picker) {
    const handle = await picker({
      suggestedName: name,
      types: [{ description: spec.label, accept: { [spec.mime]: [spec.extension] } }],
    });
    const writable = await handle.createWritable();
    await writable.write(blob);
    await writable.close();
  } else {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  if (format !== 'pdf') return { name, opened: true };

  const preview = window.open(URL.createObjectURL(blob), '_blank');
  return { name, opened: preview !== null };
}
