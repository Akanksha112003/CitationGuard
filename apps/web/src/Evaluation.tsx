import benchmark from '../../../benchmarks/results.json';

export function Evaluation() {
  return <main id="benchmark-content" tabIndex={-1} className="landing-container workspace-main benchmark" aria-labelledby="benchmark-title">
    <h1 id="benchmark-title">Retrieval benchmark</h1>
    <p>Compare verification results across lexical, semantic, and hybrid retrieval.</p>
    <div className="panel">
      <h2>Benchmark results</h2>
      <p>Measured with {benchmark.claims} synthetic claims and local inference in Node.js.</p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Benchmark results table">
        <table>
          <thead><tr>{['Retrieval', 'Recall@4', 'MRR', 'Accuracy', 'Macro F1', 'Verification time'].map(label =>
            <th key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{benchmark.rows.map(row => <tr key={row.method}>
            <th scope="row">{row.method}</th>
            <td>{(row.recallAt4 * 100).toFixed(0)}%</td>
            <td>{row.mrr.toFixed(3)}</td>
            <td>{(row.accuracy * 100).toFixed(1)}%</td>
            <td>{row.macroF1.toFixed(3)}</td>
            <td>{(row.verificationMs / 1000).toFixed(2)} s</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p>Verification time uses models already loaded. The benchmark measures performance on this synthetic dataset.</p>
      <p>Recall@4 checks whether evidence appears in the first four results. MRR rewards finding it sooner. Macro F1 gives each verdict class equal weight. Scroll the table to see all metrics on smaller screens.</p>
    </div>
  </main>;
}
