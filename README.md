# 변경의 길드

**현재 개발 버전: `guild_base.html`** (2026-12-14 기준)

이 저장소에는 현행 개발 버전과 이전 프로토타입이 함께 보관되어 있습니다. 앞으로의 게임 개발과 수정은 현행 버전만을 기준으로 합니다.

## 현행 개발 (ACTIVE)

- [guild_base.html](./guild_base.html) — 현재 게임, 유일한 현행 HTML 진입점
- [AGENTS.md](./AGENTS.md) — Codex 및 개발 도구의 필수 작업 지침
- [assets_base/](./assets_base/) — 현행 게임 전용 이미지와 [관리 목록](./assets_base/manifest.json)
- [ASSET_GUIDE.md](./ASSET_GUIDE.md) — 파일 분류, 이미지 ID와 경로, 교체 및 검증 방법

### 실행

`guild_base.html`과 `assets_base/`를 같은 디렉터리에 둡니다. 저장소 루트에서 다음 명령을 실행한 뒤 [로컬 게임](http://127.0.0.1:8000/guild_base.html)을 엽니다.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

GitHub Pages의 [게임 주소](https://brn9628v2t-hash.github.io/guild/guild_base.html)는 그대로 유지합니다. 배포할 때 HTML과 에셋 폴더를 함께 반영하세요. 게임은 화면에 필요한 이미지와 다음 장면의 일부만 상대 경로로 요청합니다.

## 이전 버전 (LEGACY · 개발 중단 / 보존)

- [guild_master.html](./guild_master.html) — 이전 길드 경영 프로토타입
- [guild_demo.html](./guild_demo.html) — 이전 길드 접수처 데모
- [assets/](./assets/), [js/](./js/) 등 이전 게임에서 사용하는 에셋과 지원 파일

레거시 HTML은 참고용이며 신규 기능, UI 수정, 버그 수정 등을 적용하지 않습니다. 기존 실행 링크와 에셋 경로 유지를 위해 파일 위치와 이름을 변경하지 않습니다.

## 개발 규칙

- 게임 기능은 `guild_base.html`을 기준으로 개발합니다. 에셋 외의 지원 파일은 현행 게임 전용으로 명시된 경우에만 작업합니다.
- 새 에셋은 모두 `assets_base/`에 저장합니다. 레거시 에셋을 직접 참조하거나 고정 이미지를 HTML에 Base64로 내장하지 않습니다.
- 신규 이미지는 확정된 공식 화풍을 따릅니다. 이미지를 추가하거나 교체하면 `assets_base/manifest.json`도 함께 갱신합니다.
- 레거시 파일의 수정, 삭제, 이동, 덮어쓰기 및 변경사항 동기화는 별도의 명시적 승인 없이는 금지합니다.
- 커밋 전에 변경 파일 목록을 확인합니다.
- 자세한 내용은 [AGENTS.md](./AGENTS.md)를 참조하세요.
