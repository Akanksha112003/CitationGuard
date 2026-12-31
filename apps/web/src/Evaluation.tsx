import benchmark from '../../../benchmarks/results.json';

export function Evaluation() {
  return <details className="rounded border border-slate-200 bg-white p-4">
    <summary className="cursor-pointer text-sm font-semibold">Benchmark results</summary>
    <p className="my-2 text-sm text-slate-600">
      Measured with {benchmark.claims} synthetic claims and local inference in Node.js.
    </p>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr>{['Retrieval', 'Recall@4', 'MRR', 'Accuracy', 'Macro F1', 'Verification time'].map(label =>
          <th key={label} className="border-b border-slate-200 p-2" scope="col">{label}</th>)}</tr></thead>
        <tbody>{benchmark.rows.map(row => <tr key={row.method}>
          <th className="p-2 capitalize" scope="row">{row.method}</th>
          <td className="p-2">{(row.recallAt4 * 100).toFixed(0)}%</td>
          <td className="p-2">{row.mrr.toFixed(3)}</td>
          <td className="p-2">{(row.accuracy * 100).toFixed(1)}%</td>
          <td className="p-2">{row.macroF1.toFixed(3)}</td>
          <td className="p-2">{(row.verificationMs / 1000).toFixed(2)} s</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mt-2 text-sm text-slate-600">
      Verification time measures the full dataset with models already loaded. This synthetic dataset measures a limited set of claims.
    </p>
  </details>;
}
