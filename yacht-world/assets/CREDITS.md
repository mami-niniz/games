# yacht-world assets

- `pano/pano-sky-sunset.jpg`, `pano/pano-sky-night.jpg`, `pano/pano-underwater.jpg`
  — generated Studio Ghibli watercolor 360° panoramas (project-owned), resampled to 2048×1024 equirectangular with the horizon line mapped to the equator so they blend into the ocean fog.
- `models/*.glb` — free CC0 1.0 models from [mint.gg](https://mint.gg) (and its `free-low-poly-models` library):
  - Quaternius (CC0): yellow-tang, royal-gramma, mandarinfish, cardinalfish, coral-grouper, humphead-wrasse, ocean-sunfish, turbot, cowfish
  - Kenney (CC0): low-poly-curved-palm-tree, low-poly-tall-palm-tree, low-poly-game-oak-tree, low-poly-game-pine-tree, low-poly-round-pine-tree, pirate-rowboat (sailing world)
  - Sculpted humpback whale `humpback-whale.glb` — [mint.gg](https://mint.gg) free low-poly/sculpted models, CC0 1.0 Universal (embedded baseColor, normal and metallicRoughness textures).
  - Sculpted whale shark `whale-shark.glb` (v20270101-1 · 오키나와 고래상어) — [mint.gg · Whale Shark](https://mint.gg/free-3d-models/whale-shark), CC0 1.0 Universal (personal/commercial use, no attribution required), created 2026-12-02, download `https://mint.gg/free-3d-models/download/whale-shark.glb` (1,378,332 B). 19,622 triangles · 1 mesh · 1 material · 3 embedded 2048×2048 textures (diffuse / ORM / normal), measured 1.67 × 0.809 × 1.9 m (pectoral span × height × nose-to-tail), broad flattened head with wide mouth, dark blue-grey back with pale spots, white underside, long pectoral fins and crescent tail, head at +Z. Shipped unmodified; the game's in-shader white spot-and-lattice layer and S-swim undulation are applied at runtime on top of the original mesh/textures.
  - Quaternius (CC0): `low-poly-shiba-inu.glb` — 제주항 시바견 (lazy island pack).
  - **1인칭 섬 상륙 산책용 고퀄 PBR 프롭 (v20261229-9 전면 교체 — 모두 CC0 1.0 Universal, mint.gg 무료 3D 모델 라이브러리, 임베디드 baseColor/ORM/normal 텍스처)**:
    - `coconut-palm-tree.glb` (3,628,664 B → 1,575,344 B) — 제주·성산포·추자도 야자수
    - `white-stone-lighthouse.glb` (2,257,148 B → 1,022,012 B) — 성산포·추자도 등대 (추자도 밤 회전 빔)
    - `blue-seaside-cottage.glb` (2,194,036 B → 1,159,360 B) — 감귤 가게 · 한치 어시장 · 방어 어시장
    - `wooden-dock-pier.glb` (2,205,712 B → 1,008,688 B) — 세 섬 공용 부두 (하단 물 베이스는 지형·바다 아래로 묻음)
    - `stacked-stone-garden-wall.glb` (2,809,320 B → 960,708 B) — 제주·추자도 돌담
    - `wooden-garden-bench.glb` (2,097,104 B → 985,116 B) — 노을 벤치 · 일출 벤치 · 모닥불 쉼터 벤치
    - `medieval-stone-well.glb` (3,624,232 B → 1,035,240 B) — Stone Well (제주 우물 · 성산포 약수터 · 추자도 등대 급수대)
    - `burning-campfire.glb` (2,137,348 B → 873,848 B) — 추자도 모닥불 (내장 불꽃 메시 + 점광원·불티 파티클)
    - `japanese-black-pine-tree.glb` (3,045,764 B → 882,500 B) — 성산포·추자도 소나무
    - 최적화: 내장 JPEG 텍스처 2048×2048 → 512×512 재인코딩(차등 품질: baseColor q82 / ORM q80 / normal q86), 인덱스 버퍼 uint32 → uint16(정점 65,535 미만) 변환. 정점·노멀·UV·토폴로지는 원본과 동일(형상 무손실). 위 9종 합계 20,953,564 B → 9,502,816 B (45%). `low-poly-shiba-inu.glb` (112 KB) 포함 lazy 섬 팩 10종 = 9,614,900 B.
  - v20261229-8 섬 프롭 중 저해상도 도형 누더기로 지적된 9종은 제거: `medieval-harbor-port.glb`, `medieval-market-stand.glb`, `medieval-wooden-gazebo.glb`, `survival-camping-tent.glb`, `pirate-fish-bucket.glb`, `wooden-signpost.glb`, `low-poly-purple-bird.glb`, `low-poly-tall-pine-tree.glb`, `low-poly-autumn-oak-tree.glb`.
- `vendor/GLTFLoader.js` — three.js r149 GLTFLoader vendored as a classic script (MIT, three.js authors); `vendor/three.min.js` r149 (MIT).
