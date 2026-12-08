import { useEffect, useState } from 'react';

// Table preview of the REAL generated .xlsx bytes: each sheet's first rows, with the letterhead logo shown.
export default function XlsxPreview({ bytes }) {
  const [state, setState] = useState({ sheets: [], logo: '', error: '' });
  const [active, setActive] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const ExcelJS = (await import('exceljs')).default;
        const wb = new ExcelJS.Workbook();
        await wb.xlsx.load(bytes.slice(0));
        const sheets = wb.worksheets.map((ws) => {
          const rows = [];
          const maxRows = Math.min(ws.rowCount, 40);
          for (let r = 1; r <= maxRows; r += 1) {
            const row = ws.getRow(r);
            const cells = [];
            for (let c = 1; c <= Math.min(ws.columnCount, 14); c += 1) {
              const v = row.getCell(c).value;
              cells.push(v == null ? '' : v instanceof Date ? v.toLocaleDateString('en-GB') : typeof v === 'object' ? (v.richText ? v.richText.map((t) => t.text).join('') : (v.result ?? v.text ?? '')) : String(v));
            }
            if (cells.some((c) => c !== '')) rows.push({ n: r, cells });
          }
          return { name: ws.name, rows, total: ws.rowCount, hasLogo: ws.getImages().length > 0 };
        });
        const media = wb.model.media?.[0];
        let logo = '';
        if (media?.buffer) {
          const blob = new Blob([media.buffer], { type: 'image/png' });
          logo = URL.createObjectURL(blob);
        }
        if (!cancelled) setState({ sheets, logo, error: '' });
      } catch (e) {
        if (!cancelled) setState({ sheets: [], logo: '', error: e?.message || 'The Excel preview could not be shown.' });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [bytes]);

  useEffect(() => () => state.logo && URL.revokeObjectURL(state.logo), [state.logo]);

  if (state.error) return <p role="alert" className="p-4 text-xs text-rose-600">{state.error}</p>;
  const sheet = state.sheets[active];
  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="report-xlsx-preview">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 dark:border-slate-800 px-3 py-2 text-xs">
        {state.sheets.map((s, i) => (
          <button
            key={s.name}
            type="button"
            onClick={() => setActive(i)}
            className={`rounded-md px-2.5 py-1 font-semibold ${i === active ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}
          >
            {s.name}
          </button>
        ))}
        <span className="ml-auto text-slate-500">Downloads as an .xlsx file</span>
      </div>
      <div className="min-h-0 flex-1 overflow-auto bg-white dark:bg-slate-950 p-3 text-[11px]">
        {state.logo && sheet?.hasLogo && <img src={state.logo} alt="SCCI logo" className="mb-2 h-10 w-auto" data-testid="report-xlsx-logo" />}
        {sheet && (
          <>
            <table className="w-full border-collapse">
              <tbody>
                {sheet.rows.map((r) => (
                  <tr key={r.n} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="w-8 pr-2 text-right text-slate-400">{r.n}</td>
                    {r.cells.map((c, i) => (
                      <td key={i} className="whitespace-nowrap px-2 py-1">{c}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {sheet.total > 40 && <p className="mt-2 text-slate-500">Showing the first rows of {sheet.total}. The file has all of them.</p>}
          </>
        )}
      </div>
    </div>
  );
}
