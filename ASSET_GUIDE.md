# 변경의 길드 에셋 관리

## 개발 범위

게임 개발은 저장소 루트의 [guild_base.html](./guild_base.html)을 기준으로 한다. 모든 신규 에셋은 [assets_base/](./assets_base/) 안에 둔다. 그 밖에는 사용자가 현행 게임 전용으로 명시한 파일만 작업한다.

`guild_master.html`, `guild_demo.html`, `assets/`, 기존 게임에서 쓰는 JS와 기타 관련 파일은 레거시로 보존한다. 별도 요청 없이 수정, 이동, 삭제하거나 덮어쓰지 않는다. 현행 게임에서 레거시 에셋을 직접 참조하지 않는다. 기존 그림을 현행 게임에 도입해야 한다면 필요한 파일만 현행 폴더에서 독립적으로 관리한다.

## 파일 배치

| `assets_base/` 아래 경로 | 용도 |
| --- | --- |
| `backgrounds/guild/`, `backgrounds/reception/` | 등급별 길드와 창구 배경 |
| `backgrounds/locations/` | 향후 장소 배경 |
| `characters/adventurers/portraits/` | 인물별 표정과 `generic/` 아래 직업별 일반 초상 |
| `characters/adventurers/sd/` | 모험가 전신 SD |
| `characters/npc/` | 의뢰인, 마을 주민, 관리 등 |
| `equipment/weapons/`, `armor/`, `shields/`, `accessories/`, `tools/` | 무기, 방어구, 방패, 장신구, 도구를 각각 `equipment/` 아래에 분류 |
| `consumables/potions/` | 소모품 |
| `heraldry/` | 문장 도형, 상징, 등급별 받침과 마스크, 조명, 그림자, 질감 |
| `documents/`, `monsters/`, `objects/` | 서류, 몬스터, 창구 소품 |
| `story/guild/`, `story/korpen/` | 기존 길드 시설과 마을 지도, 전경 및 장소 그림 |
| `ui/` | 금화, 길드 상징, 등급별 봉인 |
| `audio/bgm/`, `audio/sfx/` | 향후 배경 음악과 효과음 |

빈 폴더의 `.gitkeep`은 Git에서 경로를 유지하는 데만 사용한다. 관리 목록과 게임 코드에 등록하지 않는다. 기획용 ID나 제작 예정 목록은 실제 파일과 구분한다. 예를 들어 청소 전 E등급 배경인 `e_dirty`는 원본 내장 이미지에 없고 현재 게임에서 사용하지 않는다.

## ID와 경로

- 고정 이미지 데이터를 HTML에 Base64로 내장하지 않는다. 신규 그림은 확정된 공식 화풍을 유지하고 파일은 WebP로 관리한다. 기존 이미지를 옮길 때 재압축하지 않는다.
- 파일과 폴더 이름에는 영문 소문자, 숫자와 언더바를 쓴다. 용도를 알 수 있는 이름을 선택한다. 한 캐릭터의 표정은 같은 캐릭터 폴더에 모은다. 같은 파일명이라도 경로 전체가 고유해야 한다.
- 게임 데이터와 저장 파일에는 기존 이미지 ID를 유지한다. `modules.art.src(id)`가 이미지 ID를 HTML 기준 `./assets_base/경로.webp` 형식의 상대 경로로 변환한다. 경로에 공백을 넣지 않는다. 새 ID는 가급적 `assets_base/` 안의 경로에서 확장자를 뺀 값을 쓴다.
- 화면용 별칭과 장비 키는 `art()`가 이미지 ID로 변환한다. `pic()`의 이미지 태그, 문장 CSS 마스크와 `preload()`는 같은 `src()`를 사용한다. 모든 그림을 시작 시 내려받지 않는다. 필요한 화면과 다음 장면에 한해 로드한다.
- [manifest.json](./assets_base/manifest.json)은 파일 관리용이다. 게임은 시작할 때 이 목록을 요청하지 않는다. 아래 기존 ID 변환 규칙 외에는 ID의 하위 경로를 그대로 쓴다.

| 기존 ID | `assets_base/` 아래 실제 경로 예시 |
| --- | --- |
| `backgrounds/guild/main/guild_main_a` | `backgrounds/guild/guild_main_a.webp` |
| `backgrounds/guild_reception` | `backgrounds/reception/guild_reception.webp` |
| `characters/adventurers/edwin/neutral_20deg_left` | `characters/adventurers/portraits/edwin/neutral_20deg_left.webp` |
| `characters/adventurers/edwin/fullbody` | `characters/adventurers/sd/edwin.webp` |
| `characters/adventurers/lyra/fullbody_approved` | `characters/adventurers/sd/lyra.webp` |
| `equipment/consumables/potions/small_potion` | `consumables/potions/small_potion.webp` |

## 교체와 검증

1. 이미지를 추가, 교체, 이동, 삭제할 때 `assets_base/manifest.json`의 `assets` 배열과 집계 `count`, `totalBytes`를 함께 갱신한다. 현재 구조 버전은 `schemaVersion: 1`이다.
2. 각 항목에 `id`(고유 게임 ID), `originalId`(최초 ID), `name`(이름), `category`(분류), `path`(HTML 기준 상대 경로), `format`, `width`와 `height`(픽셀), `bytes`(파일 바이트 수), `sha256`(원본 파일의 SHA-256)을 기록한다. 신규 파일의 최초 ID는 새 ID와 같다. 교체할 때 기존 ID를 보존한다.
3. 저장소 루트에서 Python 3으로 아래 검사를 실행한다. 실제 이미지 해상도와 디코딩은 WebP를 지원하는 브라우저에서도 확인한다.

```sh
python3 - <<'PY'
from pathlib import Path
import hashlib, json
root = Path("assets_base")
m = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
rows = m["assets"]
assert len(rows) == m["count"] == len({a["id"] for a in rows})
paths = {a["path"] for a in rows}
assert len(paths) == len(rows)
assert paths == {"./" + p.as_posix() for p in root.rglob("*.webp")}
assert sum(a["bytes"] for a in rows) == m["totalBytes"]
for a in rows:
    data = Path(a["path"]).read_bytes()
    assert len(data) == a["bytes"], a["id"]
    assert hashlib.sha256(data).hexdigest() == a["sha256"], a["id"]
print(len(rows), "개 검증 완료")
PY
```

4. [README의 실행 방법](./README.md#실행)에 따라 HTTP로 열고 개발자 도구에서 이미지 요청 경로와 404, 콘솔 오류를 확인한다. 게임 화면의 콘솔에서 아래 코드를 실행하면 **검수 시에만** 전체 경로와 해상도를 검사할 수 있다.

```js
const {assets} = await (await fetch('./assets_base/manifest.json')).json()
for (const a of assets) {
  const img = new Image()
  const path = modules.art.src(a.id)
  if (path !== a.path) throw Error(a.id)
  img.src = path
  await img.decode()
  if (img.naturalWidth !== a.width || img.naturalHeight !== a.height) throw Error(a.id)
}
console.log(assets.length, '개 검증 완료')
```

5. 변경 전후 같은 저장 상태로 길드 문장, 창구, 인물과 장비를 비교한다. Git diff에서 레거시 변경이 없는지 확인한다. 배포 시 HTML과 `assets_base/`를 같은 버전으로 함께 반영한다.
