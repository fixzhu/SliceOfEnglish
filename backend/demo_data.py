"""Built-in Slice-of-Life demo lessons used when no LLM API key is configured."""

from __future__ import annotations

from copy import deepcopy
from typing import Any

DEMO_LESSONS: dict[str, dict[str, Any]] = {
    "cafe": {
        "title": "Morning Coffee Run",
        "bg_id": "cafe",
        "source": "demo",
        "lines": [
            {
                "id": 1,
                "speaker_id": "char_a",
                "expression": "neutral",
                "text": "I'm gonna grab a quick iced latte before my morning call.",
                "linking_text": "I'm gonna grab︶a quick︶iced latte before my morning call.",
                "phonetic_tip": "going to 弱读为 gonna；grab a 连读成 gra-ba；quick iced 辅音接元音连读。",
                "translation": "早会前我打算顺手买杯冰拿铁。",
                "key_phrases": [
                    {
                        "phrase": "grab a quick iced latte",
                        "meaning": "顺手快速买杯冰拿铁",
                        "note": "老外日常买吃喝几乎都用 grab，比 buy 或 purchase 接地气得多。",
                    }
                ],
                "character_comment": "别再说 I want to buy a coffee 了，用 grab 才像每天真在喝咖啡的打工人。",
            },
            {
                "id": 2,
                "speaker_id": "char_b",
                "expression": "happy",
                "text": "Wait up, I'll tag along. Could you hold the door for a sec?",
                "linking_text": "Wait︶up, I'll tag︶along. Could you hold the door for︶a sec?",
                "phonetic_tip": "wait up 连读成 wai-dup；tag along 连读；for a sec 中 for 弱读成 fer。",
                "translation": "等等我，我也一起去。能帮我扶一下门吗？",
                "key_phrases": [
                    {
                        "phrase": "tag along",
                        "meaning": "顺便跟着一起去",
                        "note": "临时决定加入别人的小行动时超好用，比 go with you 更口语。",
                    },
                    {
                        "phrase": "for a sec",
                        "meaning": "等一下、几秒钟",
                        "note": "second 的口语缩写，老外每天挂在嘴边。",
                    },
                ],
                "character_comment": "临时蹭个同行用 tag along 超自然，听起来一点都不客套。",
            },
            {
                "id": 3,
                "speaker_id": "char_a",
                "expression": "thinking",
                "text": "Sure, just don't take forever. The line gets pretty crazy around nine.",
                "linking_text": "Sure, just don't take forever. The line gets pretty crazy around︶nine.",
                "phonetic_tip": "just don't 中 t 常吞音；pretty 在美音里 t 浊化成类似 d 的音。",
                "translation": "行啊，但别磨蹭太久，九点左右排队可夸张了。",
                "key_phrases": [
                    {
                        "phrase": "take forever",
                        "meaning": "花超长时间、磨蹭半天",
                        "note": "日常轻微催促或吐槽等待时间长的经典夸张口语。",
                    }
                ],
                "character_comment": "催室友快点别用 hurry up 那么生硬，说 don't take forever 既地道又带点吐槽感。",
            },
            {
                "id": 4,
                "speaker_id": "char_b",
                "expression": "neutral",
                "text": "Gotcha. By the way, this round is on me since you covered yesterday.",
                "linking_text": "Gotcha. By the way, this round︶is︶on me since you covered yesterday.",
                "phonetic_tip": "Got you 融合成 Gotcha；round is on 连读成 roun-di-zon。",
                "translation": "明白。对了，这轮我请，昨天是你付的。",
                "key_phrases": [
                    {
                        "phrase": "on me",
                        "meaning": "我请客、算我的",
                        "note": "比 I will pay for it 简洁十倍，咖啡馆、酒吧高频句。",
                    },
                    {
                        "phrase": "covered",
                        "meaning": "替别人先垫付/买单",
                        "note": "在口语里 cover 经常表示帮忙付账或顶班。",
                    },
                ],
                "character_comment": "请客别再背 I'll treat you 了，直接一句 It's on me 帅气又自然！",
            },
            {
                "id": 5,
                "speaker_id": "char_a",
                "expression": "happy",
                "text": "Oh nice, I won't say no to free caffeine!",
                "linking_text": "Oh nice, I won't say no to free caffeine!",
                "phonetic_tip": "won't say 中 t 失去爆破，短暂停顿后直接发 say。",
                "translation": "哇不错，免费的咖啡因我可不会拒绝！",
                "key_phrases": [
                    {
                        "phrase": "say no to",
                        "meaning": "拒绝……",
                        "note": "I won't say no to... 是美剧里接受好意时常用的俏皮表达。",
                    }
                ],
                "character_comment": "能占到免费咖啡的便宜谁不开心呢？记住这句俏皮的回应。",
            },
        ],
    },
    "small_talk": {
        "title": "Weekend Catch-Up at the Park",
        "bg_id": "park",
        "source": "demo",
        "lines": [
            {
                "id": 1,
                "speaker_id": "char_b",
                "expression": "happy",
                "text": "Hey! Fancy running into you here. How's your week been?",
                "linking_text": "Hey! Fancy running︶into you here. How's your week been?",
                "phonetic_tip": "running into 连读；How's your 连读略带轻微 sh/zh 过渡音；been 弱读为 bin。",
                "translation": "嗨！真巧在这儿撞见你。这周过得怎么样？",
                "key_phrases": [
                    {
                        "phrase": "running into you",
                        "meaning": "偶遇你、撞见你",
                        "note": "run into somebody 是表达“偶遇熟人”最地道的短语，别用 meet by accident。",
                    }
                ],
                "character_comment": "街上偶遇朋友，一句 Fancy running into you here 瞬间拉近距离。",
            },
            {
                "id": 2,
                "speaker_id": "char_a",
                "expression": "neutral",
                "text": "Honestly, it's been a bit of a blur. Work kept me swamped.",
                "linking_text": "Honestly, it's been︶a bit︶of︶a blur. Work kept me swamped.",
                "phonetic_tip": "a bit of a 连续连读成 a bi-duv-a，t 浊化、of 弱读成 uh。",
                "translation": "说实话，过得迷迷糊糊的。工作把我忙晕了。",
                "key_phrases": [
                    {
                        "phrase": "a bit of a blur",
                        "meaning": "一眨眼就过去了、忙得迷糊",
                        "note": "形容日子忙到记不清细节，超级地道的母语者表达。",
                    },
                    {
                        "phrase": "swamped",
                        "meaning": "忙得不可开交",
                        "note": "比 very busy 生动得多，像被工作淹没了一样。",
                    },
                ],
                "character_comment": "别只会说 I'm very busy，用 swamped 老外一下就能体会到你有多忙。",
            },
            {
                "id": 3,
                "speaker_id": "char_b",
                "expression": "thinking",
                "text": "Tell me about it. Any fun plans to unwind this weekend?",
                "linking_text": "Tell me about︶it. Any fun plans to unwind this weekend?",
                "phonetic_tip": "about it 连读且 t 浊化成 abou-dit。",
                "translation": "可不是嘛。这周末有什么放松的好安排吗？",
                "key_phrases": [
                    {
                        "phrase": "Tell me about it",
                        "meaning": "谁说不是呢 / 我太懂了",
                        "note": "字面不是“告诉我”，而是表示强烈赞同对方的吐槽！",
                    },
                    {
                        "phrase": "unwind",
                        "meaning": "放松、卸下疲惫",
                        "note": "比 relax 更有“把紧绷的弦松下来”的画面感。",
                    },
                ],
                "character_comment": "听到老外说 Tell me about it 可别真给他长篇大论解释，人家只是在附和你！",
            },
            {
                "id": 4,
                "speaker_id": "char_a",
                "expression": "happy",
                "text": "Nothing fancy. I just wanna sleep in and binge a cozy show.",
                "linking_text": "Nothing fancy. I just wanna sleep︶in︶and binge︶a cozy show.",
                "phonetic_tip": "want to 缩读为 wanna；sleep in and 连读成 slee-pi-nan。",
                "translation": "没啥特别的，我就想睡个懒觉然后刷部轻松的剧。",
                "key_phrases": [
                    {
                        "phrase": "sleep in",
                        "meaning": "睡懒觉（比平时起得晚）",
                        "note": "不是“在里面睡”，想表达周末赖床睡懒觉就用 sleep in。",
                    },
                    {
                        "phrase": "binge",
                        "meaning": "一口气狂刷（剧）",
                        "note": "源自 binge-watch，现在口语里直接单独当动词用。",
                    },
                ],
                "character_comment": "睡懒觉叫 sleep in，别直译成 sleep late，那个老外听着怪怪的。",
            },
        ],
    },
    "workplace": {
        "title": "Quick Sync Before the Deadline",
        "bg_id": "office",
        "source": "demo",
        "lines": [
            {
                "id": 1,
                "speaker_id": "char_a",
                "expression": "thinking",
                "text": "Hey, do you have a minute to go over the slides for tomorrow?",
                "linking_text": "Hey, do you have︶a minute to go over the slides for tomorrow?",
                "phonetic_tip": "do you 常弱读滑音成 dya；have a 连读成 ha-va。",
                "translation": "嗨，你有空一起过一下明天要用的演示文稿吗？",
                "key_phrases": [
                    {
                        "phrase": "go over",
                        "meaning": "检查、仔细过一遍",
                        "note": "职场里核对文件、方案最常用的动词短语，比 check 更自然。",
                    }
                ],
                "character_comment": "找同事核对资料，用 go over 听起来既专业又不会显得很强势。",
            },
            {
                "id": 2,
                "speaker_id": "char_b",
                "expression": "neutral",
                "text": "Yeah, let's knock it out right now so we're not scrambling later.",
                "linking_text": "Yeah, let's knock︶it︶out right now so we're not scrambling later.",
                "phonetic_tip": "knock it out 连读成 kno-ki-dout；right now 中 t 不完全爆破。",
                "translation": "好啊，现在就把它搞定，免得待会儿手忙脚乱。",
                "key_phrases": [
                    {
                        "phrase": "knock it out",
                        "meaning": "快速搞定、解决掉某件事",
                        "note": "美国职场高频口语，意思接近 finish it quickly。",
                    },
                    {
                        "phrase": "scrambling",
                        "meaning": "手忙脚乱地赶工",
                        "note": "用来形容临时抱佛脚、忙得团团转的状态特别传神。",
                    },
                ],
                "character_comment": "knock it out 就是“抓紧做完”的意思，跟同事对进度时超常用。",
            },
            {
                "id": 3,
                "speaker_id": "char_a",
                "expression": "neutral",
                "text": "Smart. I'm still waiting on the final numbers from marketing, though.",
                "linking_text": "Smart. I'm still waiting︶on the final numbers from marketing, though.",
                "phonetic_tip": "waiting on 连读；句尾 though 轻读，表示轻微转折“不过”。",
                "translation": "明智。不过我还在等市场部那边的最终数据。",
                "key_phrases": [
                    {
                        "phrase": "waiting on",
                        "meaning": "在等某人/某事的反馈",
                        "note": "美式口语里等别人的材料常用 waiting on，与 waiting for 常见度相当。",
                    }
                ],
                "character_comment": "美式口语很喜欢在句尾加个 though 来委婉转折，听力里一定要抓准。",
            },
            {
                "id": 4,
                "speaker_id": "char_b",
                "expression": "happy",
                "text": "No worries, I'll ping them on Slack and give them a gentle nudge.",
                "linking_text": "No worries, I'll ping them︶on Slack︶and give them︶a gentle nudge.",
                "phonetic_tip": "them 弱读为 em；Slack and 连读；give them a 连成 gi-ve-ma。",
                "translation": "没事，我在 Slack 上敲他们一下，温和地催一催。",
                "key_phrases": [
                    {
                        "phrase": "ping them",
                        "meaning": "发消息联系/敲一下某人",
                        "note": "现代远程办公和科技公司里最常用的“发消息找人”说法。",
                    },
                    {
                        "phrase": "gentle nudge",
                        "meaning": "轻轻提醒/温和催促一下",
                        "note": "比 push them 礼貌得多，催同事配合的满分表达。",
                    },
                ],
                "character_comment": "催人别只会说 urge 或 push，用 gentle nudge 显得情商很高。",
            },
        ],
    },
    "opinions": {
        "title": "Walk Home & Remote Work Talk",
        "bg_id": "street_sunset",
        "source": "demo",
        "lines": [
            {
                "id": 1,
                "speaker_id": "char_b",
                "expression": "thinking",
                "text": "Do you actually prefer working from home, or do you miss the office?",
                "linking_text": "Do you actually prefer working from home, or do you miss the office?",
                "phonetic_tip": "Do you 弱读为 dya；the office 中 the 遇到元音读作 thee。",
                "translation": "你其实更喜欢居家办公，还是会想念去办公室？",
                "key_phrases": [
                    {
                        "phrase": "prefer working from home",
                        "meaning": "更偏好居家办公",
                        "note": "WFH (work from home) 是日常交流里的标准固定搭配。",
                    }
                ],
                "character_comment": "注意 the 在 office 前面会变成 /ði/，这是听力里很容易听漏的小细节。",
            },
            {
                "id": 2,
                "speaker_id": "char_a",
                "expression": "neutral",
                "text": "I'm kinda torn, to be honest. Skipping the commute is a huge plus.",
                "linking_text": "I'm kinda torn, to be honest. Skipping the commute︶is︶a huge plus.",
                "phonetic_tip": "kind of 弱读为 kinda；commute is a 连读成 commu-ti-za。",
                "translation": "老实说我有点纠结。省掉通勤时间确实是个大优点。",
                "key_phrases": [
                    {
                        "phrase": "kinda torn",
                        "meaning": "有点纠结、左右为难",
                        "note": "比 hesitant 或 hard to decide 更有真实内心拉扯感。",
                    },
                    {
                        "phrase": "a huge plus",
                        "meaning": "一个很大的加分项/优点",
                        "note": "聊利弊时超好用，比 big advantage 更轻松自然。",
                    },
                ],
                "character_comment": "表达纠结别再背 I have two minds 了，老外基本都说 I'm torn。",
            },
            {
                "id": 3,
                "speaker_id": "char_b",
                "expression": "neutral",
                "text": "Totally. On the flip side, staying indoors all day drives me up the wall.",
                "linking_text": "Totally. On the flip side, staying︶indoors︶all day drives me up the wall.",
                "phonetic_tip": "staying indoors all 连读平滑过渡；up the 连续滑过。",
                "translation": "确实。但反过来说，整天憋在屋里快把我逼疯了。",
                "key_phrases": [
                    {
                        "phrase": "On the flip side",
                        "meaning": "从另一方面来看、不过话说回来",
                        "note": "比 On the other hand 更口语化、更像朋友聊天。",
                    },
                    {
                        "phrase": "drives me up the wall",
                        "meaning": "把我逼疯、让我烦躁抓狂",
                        "note": "形容忍无可忍或烦透了的高频美式习语。",
                    },
                ],
                "character_comment": "写作文才用 On the other hand，真聊天说 On the flip side 才够地道。",
            },
            {
                "id": 4,
                "speaker_id": "char_a",
                "expression": "happy",
                "text": "Fair point. A hybrid schedule probably hits the sweet spot for me.",
                "linking_text": "Fair point. A hybrid schedule probably hits the sweet spot for me.",
                "phonetic_tip": "Fair point 简洁重读；probably 口语常快读成 prab-ly。",
                "translation": "有道理。混合办公的安排对我来说大概是最理想的状态。",
                "key_phrases": [
                    {
                        "phrase": "Fair point",
                        "meaning": "有道理、说得对",
                        "note": "礼貌接住对方观点时最万能的二词回应。",
                    },
                    {
                        "phrase": "hits the sweet spot",
                        "meaning": "刚好达到最佳平衡点",
                        "note": "描述“不多不少刚刚好”的绝佳高级口语表达。",
                    },
                ],
                "character_comment": "下次听别人说完很有道理的观点，直接回一句 Fair point 准没错。",
            },
        ],
    },
    "venting": {
        "title": "Late Night Roommate Venting",
        "bg_id": "room",
        "source": "demo",
        "lines": [
            {
                "id": 1,
                "speaker_id": "char_a",
                "expression": "thinking",
                "text": "Ugh, my takeout's been stuck twenty minutes away for half an hour.",
                "linking_text": "Ugh, my takeout's been stuck twenty minutes︶away for half︶an︶hour.",
                "phonetic_tip": "minutes away 连读；half an hour 连读成 ha-fa-nour（h 不发音）。",
                "translation": "烦死了，我的外卖卡在二十分钟路程的地方已经半小时了。",
                "key_phrases": [
                    {
                        "phrase": "stuck",
                        "meaning": "卡住、动弹不得",
                        "note": "外卖延迟、堵车、做题卡壳全都可以用 stuck。",
                    }
                ],
                "character_comment": "外卖半天不到别用 delayed 那么书面，一句 My takeout is stuck 就很真实。",
            },
            {
                "id": 2,
                "speaker_id": "char_b",
                "expression": "neutral",
                "text": "Let me guess, did the app give you a bogus delivery window again?",
                "linking_text": "Let me guess, did the app give you a bogus delivery window︶again?",
                "phonetic_tip": "Let me 常连读弱化成 lemme；window again 之间带轻微 w 滑音。",
                "translation": "我猜猜，软件是不是又给了你一个瞎写的送达时间？",
                "key_phrases": [
                    {
                        "phrase": "bogus",
                        "meaning": "假的、不靠谱的、糊弄人的",
                        "note": "美式日常吐槽高频词，比如 bogus excuse 瞎编的借口。",
                    },
                    {
                        "phrase": "delivery window",
                        "meaning": "预计送达时间段",
                        "note": "快递、外卖、上门维修时间段在英文里都叫 window。",
                    },
                ],
                "character_comment": "预计送达时间段不叫 delivery time slot 那么啰嗦，直接叫 delivery window。",
            },
            {
                "id": 3,
                "speaker_id": "char_a",
                "expression": "neutral",
                "text": "Yep. And I'm starving, so I'm trying not to lose my cool over dinner.",
                "linking_text": "Yep. And︶I'm starving, so I'm trying not to lose my cool︶over dinner.",
                "phonetic_tip": "And I'm 连读成 an-dim；cool over 连读成 coo-lo-ver。",
                "translation": "对啊。而且我快饿扁了，正在努力别为顿晚饭破防发火。",
                "key_phrases": [
                    {
                        "phrase": "lose my cool",
                        "meaning": "情绪失控、破防发脾气",
                        "note": "比 get angry 更有画面感，反义是 keep your cool 保持冷静。",
                    }
                ],
                "character_comment": "强忍着不发脾气叫 trying not to lose my cool，超级日常的室友吐槽。",
            },
            {
                "id": 4,
                "speaker_id": "char_b",
                "expression": "happy",
                "text": "Hang in there. I've got leftover dumplings if you wanna tide yourself over.",
                "linking_text": "Hang︶in there. I've got leftover dumplings︶if you wanna tide yourself︶over.",
                "phonetic_tip": "Hang in 连读成 ha-ngin；want to 弱读为 wanna。",
                "translation": "挺住啊。我这儿还有剩饺子，你要不要先垫垫肚子。",
                "key_phrases": [
                    {
                        "phrase": "Hang in there",
                        "meaning": "撑住、再坚持一下",
                        "note": "安慰正在熬难关或等外卖饿晕的朋友时必用。",
                    },
                    {
                        "phrase": "tide yourself over",
                        "meaning": "暂时救急、先垫垫肚子顶一会儿",
                        "note": "吃饭前先吃点小零食撑到正餐的地道说法。",
                    },
                ],
                "character_comment": "先吃点东西垫肚子用 tide over，这词学会了瞬间提升口语质感。",
            },
        ],
    },
}


def get_demo_lesson(scene_tag: str) -> dict[str, Any]:
    """Return a deep copy of a built-in demo lesson for the given scene tag."""
    key = scene_tag if scene_tag in DEMO_LESSONS else "cafe"
    return deepcopy(DEMO_LESSONS[key])
