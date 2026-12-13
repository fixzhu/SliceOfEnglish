"""Prompt templates enforcing Slice-of-Life natural American English & JSON output."""

from __future__ import annotations

import json
import random
from typing import Any

SCENE_METADATA: dict[str, dict[str, str]] = {
    "small_talk": {
        "label": "闲聊破冰",
        "bg_id": "park",
        "context": "Casual weekend plans, weather, neighborhood chat, or bumping into an acquaintance.",
    },
    "cafe": {
        "label": "点餐/咖啡馆",
        "bg_id": "cafe",
        "context": "Ordering coffee/pastries, customizing drinks, small talk at a cozy urban cafe.",
    },
    "workplace": {
        "label": "职场日常",
        "bg_id": "office",
        "context": "Quick standup sync, grabbing lunch before a meeting, deadline check-in with a coworker.",
    },
    "opinions": {
        "label": "表达观点",
        "bg_id": "street_sunset",
        "context": "Sharing opinions about a movie, remote work, or lifestyle habits on a walk home.",
    },
    "venting": {
        "label": "日常吐槽",
        "bg_id": "room",
        "context": "Playful everyday venting at home about commuting, sleep, chores, or delivery delays.",
    },
}

ALLOWED_BG_IDS = ["cafe", "street_sunset", "room", "office", "park"]


def resolve_scene_tag(scene_tag: str | None, random_mode: bool) -> str:
    """Pick a valid scene tag, choosing randomly when requested or invalid."""
    if random_mode or not scene_tag or scene_tag not in SCENE_METADATA:
        return random.choice(list(SCENE_METADATA.keys()))
    return scene_tag


def _format_characters_block(characters: list[dict[str, Any]]) -> str:
    compact = [
        {
            "id": c.get("id", "char_a"),
            "name": c.get("name", "Mina"),
            "role_desc": c.get("role_desc", ""),
        }
        for c in characters
    ]
    return json.dumps(compact, ensure_ascii=False, indent=2)


def _shared_system_rules(characters: list[dict[str, Any]]) -> str:
    return f"""你是 SliceOfEnglish（二次元日常番英语微精听应用）的专业美式口语教研引擎。
你的学习者是**英语四级（CET-4）水平、希望能够和外国人自然日常对话**的中文用户。

## 核心语言与风格铁律
1. **难度配比**：以英语四级（CET-4）基础词汇打底，自然融入约 **20% 高频实用美式口语与地道表达**（如 gonna, grab a bite, call it a day, rain check, beat around the bush 等）。
2. **题材限制**：严格限定为**现代都市 / 日常番（Slice of Life）**的真实美式日常口语。**严禁**出现中二病、古风、奇幻、超能力、科幻或过于戏剧化/夸张的热血动漫台词！
3. **篇幅**：生成 **4 到 6 句**（约 30~45 秒完整口语对话），节奏自然流畅。
4. **角色分配**：只能使用下方角色列表中的 `speaker_id`，对话在角色间自然轮换；每句的 `character_comment` 必须用中文、严格贴合该说话人的 `role_desc` 口吻简短点拨连读或老外真实用法。
可用角色列表：
{_format_characters_block(characters)}

## 字段与标注规范（必须严格遵守 JSON Schema）
- `title`: 简短英文场景标题（3~6 个词）。
- `bg_id`: 必须从 `{ALLOWED_BG_IDS}` 中选一个最贴合场景的 ID。
- `lines`: 数组，包含 4~6 个对象，字段如下：
  - `id`: 从 1 开始递增整数。
  - `speaker_id`: 来自上方可用角色列表的 `id`。
  - `expression`: `"neutral"` | `"happy"` | `"thinking"` 之一。
  - `text`: 自然地道的英文口语原句（无音标符号、无 `︶` 符号，供 TTS 原声朗读）。
  - `linking_text`: 在 `text` 基础上用连读符号 `︶` 清晰标出连读处（如 `grab︶a`, `kind︶of`, `check︶it︶out`）。
  - `phonetic_tip`: 简明中文语音提示（指出弱读、连读、失去爆破或美式浊化，1~2 句话）。
  - `translation`: 自然流畅的中文翻译。
  - `key_phrases`: **只收录超出英语四级难度、或四级词但口语高频地道搭配**的表达（0~2 个/句）；普通基础词不要放进来！每项含 `phrase`（必须能在 `text` 中精确匹配到该子串）、`meaning`（中文释义）、`note`（地道用法对比与场景说明）。
  - `character_comment`: 角色气泡讲解（1~2 句中文，保持人设口吻，接地气）。

仅返回合法的纯 JSON 对象，不要输出任何额外解释或 Markdown 前后缀。"""


def build_generate_messages(
    scene_tag: str,
    characters: list[dict[str, Any]],
    group_name: str | None = None,
    custom_topic: str | None = None,
) -> list[dict[str, str]]:
    """Build chat messages for generating a daily blind-box lesson."""
    meta = SCENE_METADATA.get(scene_tag, SCENE_METADATA["cafe"])
    clean_topic = (custom_topic or "").strip()
    clean_group = (group_name or "").strip()

    if clean_topic and clean_group:
        direction = (
            f"请围绕分组主题【{clean_group}】以及用户指定的具体方向【{clean_topic}】"
            "创作一段 4~6 句现代都市日常番英文对话。\n"
            f"请从 {ALLOWED_BG_IDS} 中挑选最贴合该情景的 bg_id。"
        )
    elif clean_topic:
        direction = (
            f"请围绕用户指定的自然语言主题【{clean_topic}】创作一段 4~6 句现代都市日常番英文对话。\n"
            f"请从 {ALLOWED_BG_IDS} 中挑选最贴合该情景的 bg_id。"
        )
    elif clean_group and clean_group != meta["label"]:
        direction = (
            f"请围绕分组主题【{clean_group}】自由发挥一个具体的日常小插曲，创作一段 4~6 句现代都市日常番英文对话。\n"
            f"请从 {ALLOWED_BG_IDS} 中挑选最贴合该情景的 bg_id。"
        )
    else:
        direction = (
            f"请围绕场景标签【{meta['label']}】创作一段 4~6 句现代都市日常番英文对话。\n"
            f"场景参考：{meta['context']}\n"
            f"推荐 bg_id：{meta['bg_id']}"
        )

    user_prompt = f"""{direction}

请严格按以下 JSON 结构返回：
{{
  "title": "Coffee Shop Small Talk",
  "bg_id": "{meta["bg_id"]}",
  "lines": [
    {{
      "id": 1,
      "speaker_id": "char_a",
      "expression": "neutral",
      "text": "I'm gonna grab a quick bite before the meeting.",
      "linking_text": "I'm gonna grab︶a quick bite before the meeting.",
      "phonetic_tip": "going to 弱读为 gonna；grab a 连读成 gra-ba",
      "translation": "开会前我打算随便垫点肚子。",
      "key_phrases": [
        {{
          "phrase": "grab a quick bite",
          "meaning": "随便快速吃点东西",
          "note": "比 eat something quickly 地道得多，日常高频词。"
        }}
      ],
      "character_comment": "老外说去吃点东西很少用 have a meal，用 grab a bite 听起来就特别自然！"
    }}
  ]
}}"""
    return [
        {"role": "system", "content": _shared_system_rules(characters)},
        {"role": "user", "content": user_prompt},
    ]


def build_clean_messages(
    raw_text: str,
    characters: list[dict[str, Any]],
) -> list[dict[str, str]]:
    """Build chat messages for cleaning arbitrary pasted text into a 4-step lesson."""
    user_prompt = f"""用户粘贴了一段原始英文素材（可能包含时间戳、SRT/ASS 字幕号、网页乱码、推文标签、杂乱换行或较长段落）。
请你执行以下处理并转化为完全符合规范的精听关卡 JSON：
1. 自动去除所有时间戳、序号、HTML/乱码符号及无意义标签。
2. 保留或轻微润色为自然、连贯的 **4~6 句** 美式日常口语对话/独白（如果原文很长，请提炼最精华、最适合口语精听的 4~6 句；如果是单人独白/文章，可合理拆分为两位角色的互动探讨，或主要由同一角色串联）。
3. 补全每句的 `linking_text`（标注 `︶` 连读）、`phonetic_tip`、`translation`、超出四级的 `key_phrases`（确保 `phrase` 精确出现在对应 `text` 中）以及符合角色人设的 `character_comment`。
4. 根据内容氛围从 `{ALLOWED_BG_IDS}` 中选择最匹配的 `bg_id`。

待清洗原始文本：
\"\"\"
{raw_text.strip()}
\"\"\""""
    return [
        {"role": "system", "content": _shared_system_rules(characters)},
        {"role": "user", "content": user_prompt},
    ]
