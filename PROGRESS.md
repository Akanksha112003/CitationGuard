# CitationGuard progress

- **M00 and M01.** The original foundation and verification snapshot were restored together through the recreated repository's first merged pull request, #2. Browser inference, TXT and PDF uploads, page citations, and the NestJS health and verification endpoints were exercised with real inputs.
- **M02.** Pull request #3 added a service worker, IndexedDB workspace save and restore, three examples, verdict filters, Markdown export, and optional SmolLM2 claim extraction. Edge verified a fresh offline navigation and verification after online setup. It also verified a two-claim SmolLM2 split. WebGPU falls back to WebAssembly when startup checks or inference fail.
- **M03.** The release branch adds name-aware evidence retrieval, a measured 33-claim benchmark, updated documentation, and a current workspace screenshot. The benchmark and tests also record remaining classification limitations.
- **GitHub workflow.** Changes go through the named feature branches and CI. Squash commits use explicit messages. The Git credential selected for this clone is `Akanksha112003`.
- **Release verification.** The public build is served through GitHub Actions. Confirm the deploy run and verify the Atlas example against the public site after release.
