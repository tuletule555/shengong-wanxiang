export type StoryResult = 'proof' | 'ally' | 'pressure' | 'withdraw' | 'secret' | 'favor' | 'merit' | 'shared';

export interface StoryDefinition {
  title: string;
  label: string;
  bg: string;
  cast: string[];
  kind: 'audience' | 'personal' | 'group';
  bond: number;
  requires?: [string, StoryResult];
  nodes: Record<string, { speaker: number; text: string; choices: ({ label: string; to: string } |
    { label: string; result: StoryResult; text: string })[] }>;
}

// After a promise, the two people must decide how to live with it.
const vows: Record<string, [string, string, string, string, string, string]> = {
  emperor: ['灯下留白', '起居注里，这一夜该怎样写？朕想听你的真话。', '请照实记下一同议事的时辰', '朱笔停在你姓名之后。他把笔递来，要你亲手添上最后一句。', '只写今夜落雪', '雪停时，两个人的手炉还放在同一张案上。'],
  wen: ['药庐的第二把钥匙', '江南来信，旧药庐只够住两个人。若有病家叩门呢？', '把前院辟作义诊间', '他把门槛拆了，说这样轮椅也能进来。', '另租一间铺子，把家留给彼此', '两把钥匙一大一小，拴在了同一根红线上。'],
  lu: ['交班之前', '今夜我若走了，宫门还有十七个人要替我担责。', '等换防簿上十七人都签了名', '他把最后一班岗守到了天亮。', '将出城的日子另写在家书里', '他当着你的面拆去盔缨，夹在家书中。'],
  rom_concubine: ['并蒂花签', '人人都叫我倚着你的凤印过活。若意见相左呢？', '把异议也记在宫册里', '她提笔批驳了你头一道采买令，你们一同笑了。', '留一把只有她能开的库锁', '铜钥匙响过，库门从内打开。'],
  rom_hostage: ['塞外家书', '父王问你愿随我到哪里。边界那头，没有人认识你。', '同去边市，先学会彼此的语言', '你在回函末尾第一次写对了他的乳名。', '把两边的家书收进一个鞍囊', '他把缰绳交给你，自己翻身上了另一匹马。'],
  rom_master: ['山门问路', '若有一日山雾遮天，看不见星，你可还愿跟我走？', '请他收起星盘，同问樵人', '樵人笑指渡口，国师头一回误了观星的时辰。', '把两人的生辰从签筒里拣出来', '薄木签随溪水远去。你们约好，此后不再占归期。'],
  rom_actor: ['散场以后', '卸过妆，摘下头面，我该用哪个名字去见你？', '在戏单末尾写下他的本名', '今夜谢幕，他终于听见有人喊出自己的名字。', '递给他一面素镜', '水粉洗净，镜里只剩你们和窗外一树槐花。']
};

const promises: Record<string, StoryDefinition> = Object.fromEntries(Object.entries(vows).map(([id, [title, text, a, first, b, second]]) =>
  ['promise_' + id, {
    title, label: title, kind: id === 'emperor' ? 'audience' : 'personal', bond: 900, cast: [id],
    bg: id === 'emperor' ? 'palace_hall' : 'garden',
    nodes: { start: { speaker: 0, text, choices: [
      { label: a, result: 'shared', text: first }, { label: b, result: 'secret', text: second }
    ] } }
  }]));

export const PALACE_STORIES: Record<string, StoryDefinition> = {
  ...promises,
  "grain_petition": {
    "title": "两本漕粮簿",
    "label": "应下御前的漕粮问对",
    "bg": "palace_hall",
    "cast": [
      "emperor",
      "maid_qingdai"
    ],
    "kind": "audience",
    "bond": 280,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "御案上两份奏本记的是同一艘粮船，一份说已到仓，一份说折返。天子叫内侍撤去灯屏，只让你先看原簿。",
        "choices": [
          {
            "label": "请核过船的时辰",
            "to": "a"
          },
          {
            "label": "先问下落不明的船户",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "青黛隔帘递来漕船的过闸小票。夹页上竟有官仓与民渡两套印记。",
        "choices": [
          {
            "label": "坚持先对账，再处理递折的人",
            "result": "proof",
            "text": "天子准许核对两地原簿。河工月底据此补上了缺失的粮册。"
          },
          {
            "label": "请缓追经手人，优先让粮米上市",
            "result": "merit",
            "text": "御批只写了先开官仓。数日后，城郊米价终于稳住。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "天子叫人传话，却得知领船的老水手在殿外跪了半日。",
        "choices": [
          {
            "label": "请准他先起身陈情",
            "result": "ally",
            "text": "两份奏本都被暂扣。老水手留下了敢在日后当面作证的承诺。"
          },
          {
            "label": "请内侍记下供词，暂且告退",
            "result": "withdraw",
            "text": "内侍将这段供词记进了宫中留档。旧案交还户部。"
          }
        ]
      }
    }
  },
  "quiet_chamber": {
    "title": "残灯后的空白",
    "label": "赴内殿赴一盏冷茶",
    "bg": "chamber",
    "cast": [
      "emperor"
    ],
    "kind": "audience",
    "bond": 600,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "皇帝把御笔搁在空着的奏笺上。案边没有今日的点心，只有两盏旧茶。",
        "choices": [
          {
            "label": "问他今日最不愿听见哪句话",
            "to": "a"
          },
          {
            "label": "替他把灯挑亮，静候片刻",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "他将空白奏笺折起，说人人见他都要报喜。",
        "choices": [
          {
            "label": "坦言亲近的人也有各自的难处",
            "result": "ally",
            "text": "他将空白奏笺交你留存，说下回若有难言，也可当面告诉他。"
          },
          {
            "label": "顺势替亲眷求一桩差事",
            "result": "pressure",
            "text": "他等你说完，收回了空白奏笺，转而叫值事内侍进来。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "烛光上移，照出案上一行没写完的旧诗。",
        "choices": [
          {
            "label": "续他最后一句",
            "result": "favor",
            "text": "他笑问你从何处读过这样的句法，又亲手添了一盏茶。"
          },
          {
            "label": "将旧诗卷起，留在原处",
            "result": "secret",
            "text": "旧诗收回套里。自此养心殿记住了你替他守住这一刻。"
          }
        ]
      }
    }
  },
  "night_questions": {
    "title": "帘外问讯",
    "label": "留步听御前问讯",
    "bg": "palace_hall",
    "cast": [
      "emperor",
      "maid_qingdai"
    ],
    "kind": "audience",
    "bond": 0,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "内侍带走廊下随侍。天子问起近来宫中关于你的两种传闻，却只把其中一份给你看。",
        "choices": [
          {
            "label": "请他当面核对两份说辞",
            "to": "a"
          },
          {
            "label": "只答你亲眼见到的那一段",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "第二份来自与你并不和睦的人，时辰却写错了一刻。",
        "choices": [
          {
            "label": "指出错处，要求留下原件",
            "result": "proof",
            "text": "御前把错写时辰的原件封存，未令六宫立即站队。"
          },
          {
            "label": "当场追问谁递了这份话",
            "result": "pressure",
            "text": "天子合上两张纸，这一问也进入了内侍的笔录。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "青黛在帘外候着，手中还攥着当天的值簿。",
        "choices": [
          {
            "label": "请青黛递入值簿",
            "result": "merit",
            "text": "御前允值簿留存，并免传青黛先行问话。"
          },
          {
            "label": "独自担下口舌，护住随侍",
            "result": "secret",
            "text": "你请随侍回避，在案前留下仅署自己名字的说明。"
          }
        ]
      }
    }
  },
  "grain_hearing": {
    "title": "石渠再审",
    "label": "赴石渠书房复核旧案",
    "bg": "palace_hall",
    "cast": [
      "emperor",
      "maid_qingdai"
    ],
    "kind": "audience",
    "bond": 450,
    "requires": [
      "grain_petition",
      "proof"
    ],
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "几个月后，重新装订的粮簿送入御前。写在最下面的，是一位没来领赏的渡口妇人。",
        "choices": [
          {
            "label": "查她为何没来领赏",
            "to": "a"
          },
          {
            "label": "核对新册究竟少了几户",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "青黛查得她已将同村亲眷移到灾区运粮的落脚处。",
        "choices": [
          {
            "label": "请按实功给渡口众人一并记名",
            "result": "merit",
            "text": "调粮牒上终于有了真正救过人的那些名字。"
          },
          {
            "label": "只请免去她家今年的徭役",
            "result": "secret",
            "text": "御批没有把她的名字公布，她家安稳过了冬。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "原来几处村子还在县册之外，抄录人从未去过。",
        "choices": [
          {
            "label": "亲验旧籍并请重抄",
            "result": "proof",
            "text": "石渠卷中留下了你们核过的地名与口供。"
          },
          {
            "label": "止于眼前已经覆核的部分",
            "result": "withdraw",
            "text": "天子收起副卷，等开春再召河官议这几处村落。"
          }
        ]
      }
    }
  },
  "wen_records": {
    "title": "春药房旧签",
    "label": "随温太医核药签",
    "bg": "hospital",
    "cast": [
      "wen"
    ],
    "kind": "personal",
    "bond": 400,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "温叙白递来两枚编号相同的药签。一枚在药筐底下，另一枚却盖着太医院的收讫印。",
        "choices": [
          {
            "label": "翻药房领用册",
            "to": "a"
          },
          {
            "label": "向药商问清两枚印的来路",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "一名药童的名字被朱笔划掉，旁边留了一截没有写完的时辰。",
        "choices": [
          {
            "label": "先找药童核口供",
            "result": "proof",
            "text": "温叙白在旧签上加印，药童答应以后替你们辨认笔迹。"
          },
          {
            "label": "暂替药童保住名籍",
            "result": "ally",
            "text": "温叙白撤去尚未上报的名字，日后再请药童补录。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "药商说他那天换过马车，留下了车夫签押。",
        "choices": [
          {
            "label": "请他把签押一并交出",
            "result": "merit",
            "text": "温叙白当面还了干净一份的药钱，换来一张可核的收条。"
          },
          {
            "label": "允他先赎回自己的旧签",
            "result": "secret",
            "text": "药商收回旧签，自此为你们预留一份原始药材清单。"
          }
        ]
      }
    }
  },
  "lu_gate": {
    "title": "门灯错一更",
    "label": "随陆统领核值夜灯",
    "bg": "submap_palace",
    "cast": [
      "lu"
    ],
    "kind": "personal",
    "bond": 440,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "陆沉舟指着西华门下的一盏灯。宫里报过二更，掌灯人写的却还是一更。",
        "choices": [
          {
            "label": "请他调出两班换值的人",
            "to": "a"
          },
          {
            "label": "记下错灯，去查未送到的文书",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "过来的只有一个年轻门卒，衣裳还带着雨水。",
        "choices": [
          {
            "label": "护他一夜，等备好证词",
            "result": "ally",
            "text": "陆沉舟让门卒调往内岗。次旬他愿留下亲笔值单。"
          },
          {
            "label": "当面核准未落墨的时辰",
            "result": "proof",
            "text": "夜禁誊簿上多了一处不可抹去的旁证。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "柜里有一页出入票，背面写了与实际不符的去处。",
        "choices": [
          {
            "label": "交陆沉舟走正式复核",
            "result": "merit",
            "text": "明面上的宫门交接照常进行，漏报的票被重查。"
          },
          {
            "label": "只归还票根，省得牵连小卒",
            "result": "secret",
            "text": "你们将小卒的名字压在值簿底下，没人再拿它问责。"
          }
        ]
      }
    }
  },
  "su_winter": {
    "title": "西苑炭牌",
    "label": "赴西苑对冬炭份例",
    "bg": "submap_palace",
    "cast": [
      "rom_concubine"
    ],
    "kind": "personal",
    "bond": 420,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "苏婉清在水榭为三处宫苑分炭牌。最后拿到木牌的是两位新来的宫女，她们从今早便在等。",
        "choices": [
          {
            "label": "请先给没炭的人家",
            "to": "a"
          },
          {
            "label": "留在堂上对供单",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "苏婉清拿出自己那张牌，问如何让内务府补足这笔账。",
        "choices": [
          {
            "label": "联名呈份例，不记私情",
            "result": "merit",
            "text": "牌面落了你们两人的名字，缺炭的宫终于领了新炭。"
          },
          {
            "label": "替她分担私房银与责问",
            "result": "ally",
            "text": "她收下你补的份例，也把备用炭钥匙交给了你。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "仓册注明两车已交付，墙根却连旧车辙也未见。",
        "choices": [
          {
            "label": "请运炭人具结",
            "result": "proof",
            "text": "两张仓单一同入册，差役再无从改口。"
          },
          {
            "label": "先抄原单，让渡过这个寒夜",
            "result": "secret",
            "text": "你们等天亮才把抄件送出去，免了深夜的争执。"
          }
        ]
      }
    }
  },
  "prince_ledger": {
    "title": "三页合股旧约",
    "label": "赴别院复看合股旧约",
    "bg": "observatory",
    "cast": [
      "rom_prince"
    ],
    "kind": "personal",
    "bond": 500,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "靖安王摊开三页旧约，偏把写分红的一页翻了过去。他要你先找出谁替商号垫付了第一次亏空。",
        "choices": [
          {
            "label": "找当年掌柜当面问",
            "to": "a"
          },
          {
            "label": "先把账发给另两家合伙人",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "账房外立着一间早被修过的旧库，据说最早垫钱的是掌柜母亲。",
        "choices": [
          {
            "label": "请她落名归还垫银",
            "result": "ally",
            "text": "靖安王按你拟的条目重签合股文书。"
          },
          {
            "label": "留下单据，另找人验过手数",
            "result": "proof",
            "text": "旧约的底稿被锁进柜里，后面再无人能抵赖。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "靖安王提醒公开账目会惊动此前反复抽水的人。",
        "choices": [
          {
            "label": "仍给所有出资人看总账",
            "result": "merit",
            "text": "亏空摊清，商户按能承受的份额补足。"
          },
          {
            "label": "以错账暗敲对方让利",
            "result": "pressure",
            "text": "对方暂且让步，却开始盘问你名下的铺子。"
          }
        ]
      }
    }
  },
  "minister_names": {
    "title": "落榜卷上三姓",
    "label": "赴书院试听复讲",
    "bg": "garden",
    "cast": [
      "rom_minister"
    ],
    "kind": "personal",
    "bond": 460,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "裴清晏请你辨一卷被退回的策论。落款被抹去，纸背却有三处不同的押字。",
        "choices": [
          {
            "label": "请三位学子分别复讲",
            "to": "a"
          },
          {
            "label": "把考题和答卷一同拿回堂上",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "有人说起自己铺过哪一段堤，有人只背现成辞章。",
        "choices": [
          {
            "label": "请实地做过的人补写证词",
            "result": "proof",
            "text": "这份补证随同原卷入档，旧阅卷人无权单独拆卷。"
          },
          {
            "label": "让三人平等各写一段",
            "result": "merit",
            "text": "书院留下了三份不同的实务见解。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "裴清晏提醒复议会招来同榜世家的反问。",
        "choices": [
          {
            "label": "与你同署递复议书",
            "result": "ally",
            "text": "裴清晏签了自己的名字，照原卷追问考官。"
          },
          {
            "label": "先核实被消掉的姓名",
            "result": "secret",
            "text": "席间无人被点名，三位学子也得以补全自己的记录。"
          }
        ]
      }
    }
  },
  "hostage_trade": {
    "title": "折返的边市信使",
    "label": "赴别院核边市回函",
    "bg": "observatory",
    "cast": [
      "rom_hostage"
    ],
    "kind": "personal",
    "bond": 460,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "赫连烬把一卷货册放在桌上，向你指了两处名字。一处是边市商队，另一处是开春便没回家的牧人。",
        "choices": [
          {
            "label": "先问商路上有谁等药",
            "to": "a"
          },
          {
            "label": "核对货册两地定价",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "原来失踪的人带走了两匣药，有一匣是替老兵赊下的。",
        "choices": [
          {
            "label": "凑足药并请双方写下收据",
            "result": "merit",
            "text": "新运来的药平分两地，边市因此重新挂出开市牌。"
          },
          {
            "label": "让可信的带路人为他留一条归路",
            "result": "ally",
            "text": "赫连烬将一封未盖印的关外信交你保管。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "他找来一片写着欠价的皮签，认出是旧识的手笔。",
        "choices": [
          {
            "label": "留签核清价目",
            "result": "proof",
            "text": "货单随第一批骡车回去，错价得到更正。"
          },
          {
            "label": "让旧识自行还账",
            "result": "secret",
            "text": "你没有当众点名；欠价由两地人悄悄补清。"
          }
        ]
      }
    }
  },
  "master_clock": {
    "title": "漏刻不同声",
    "label": "赴观星台复校夜漏",
    "bg": "observatory",
    "cast": [
      "rom_master"
    ],
    "kind": "personal",
    "bond": 400,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "两座铜漏同夜响了不同的刻数。谢云鹤请你挑一个时辰亲自陪他听水。",
        "choices": [
          {
            "label": "查值夜人记下的阴晴",
            "to": "a"
          },
          {
            "label": "核量铜漏里存水的多寡",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "那夜风急，房门关得太早，叫鼓人未听见第一通响。",
        "choices": [
          {
            "label": "让值夜人自陈，添一份值簿",
            "result": "proof",
            "text": "校漏记上多了一条当夜风向和见证人的签押。"
          },
          {
            "label": "替值夜人照看下一轮",
            "result": "ally",
            "text": "谢云鹤应你同守天明，次日亲自重演校漏。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "两座漏壶刻痕不同，其中一只还是先帝时的旧物。",
        "choices": [
          {
            "label": "上报前先实量旧痕",
            "result": "merit",
            "text": "改正后的新刻度让守夜人终于按同一个时辰交班。"
          },
          {
            "label": "留下旧痕，记成来年的课题",
            "result": "secret",
            "text": "那只旧漏保留在偏架上，后人仍有一器可验。"
          }
        ]
      }
    }
  },
  "actor_understudy": {
    "title": "未开场的替戏",
    "label": "赴梨园看临时换角",
    "bg": "submap_street",
    "cast": [
      "rom_actor"
    ],
    "kind": "personal",
    "bond": 420,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "柳惊鸿叫后台放慢锣鼓。替戏的小徒弟熟词，却没人告诉她今晚为何临时换角。",
        "choices": [
          {
            "label": "把换角缘由告诉她",
            "to": "a"
          },
          {
            "label": "留下看置换前后的戏单",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 0,
        "text": "徒弟听明白后，想为被换下的人留最后谢幕的位置。",
        "choices": [
          {
            "label": "让师徒同登台行礼",
            "result": "ally",
            "text": "柳惊鸿替两人报了姓名，从此把后台门牌也留给了你。"
          },
          {
            "label": "请她先把最难的一折唱给自己听",
            "result": "merit",
            "text": "这一夜她唱得比堂里安排的短折更稳。"
          }
        ]
      },
      "b": {
        "speaker": 0,
        "text": "重印的戏单抹去一个名字，旧单还在烛架底下。",
        "choices": [
          {
            "label": "将两份戏单一同收存",
            "result": "proof",
            "text": "台班自己的账里保住了当夜真正登过台的人。"
          },
          {
            "label": "请柳惊鸿保密，等旧角养好再补演",
            "result": "secret",
            "text": "旧角回来时，梨园仍为她留着原来的牌位。"
          }
        ]
      }
    }
  },
  "winter_accounts": {
    "title": "两宫同席核炭",
    "label": "",
    "bg": "submap_palace",
    "cast": [
      "queen",
      "hua"
    ],
    "kind": "group",
    "bond": 0,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "中宫和翊坤宫的人同时在场，两张炭单都盖了真印，可棚下只有一车新炭。",
        "choices": [
          {
            "label": "请两宫分开说各自的领单",
            "to": "a"
          },
          {
            "label": "先请两位主位同席坐定",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "账房手中只有一枚能证明出库时辰的木筹。",
        "choices": [
          {
            "label": "让负责点车的人入场对印",
            "result": "proof",
            "text": "木筹的刻痕第一次在六宫面前被对清。"
          },
          {
            "label": "把现下少的炭先送去冷屋",
            "result": "merit",
            "text": "礼账留待核对，最冷的一处先领到了新炭。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "廊下没人再说话，只有车轮沿柱脚滚过。",
        "choices": [
          {
            "label": "请二位联署担起短缺",
            "result": "shared",
            "text": "两宫终于在同一张单上具名，份例从今往后按实发。"
          },
          {
            "label": "顺着更亲近的一方追问",
            "result": "pressure",
            "text": "受指摘的一宫记下了你的站位。"
          }
        ]
      }
    }
  },
  "clinic_patrol": {
    "title": "药房夜间借钥",
    "label": "",
    "bg": "hospital",
    "cast": [
      "wen",
      "rom_concubine"
    ],
    "kind": "group",
    "bond": 0,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "苏婉清正替一位发热的宫女候药，温太医却找不到药柜的第二把钥匙。",
        "choices": [
          {
            "label": "请苏婉清守着病人",
            "to": "a"
          },
          {
            "label": "请温太医先留下一纸用药说明",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "温太医翻出昨日由两人共同签过的一张领药条。",
        "choices": [
          {
            "label": "对照领药条叫回当事人",
            "result": "proof",
            "text": "药柜按原条开封，两边都留下了能追查的签押。"
          },
          {
            "label": "先从平常药材配一剂急用",
            "result": "merit",
            "text": "药汤先送到了床前，缺钥匙的账留到白日再核。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "苏婉清愿把自己宫中的药匣递来应急。",
        "choices": [
          {
            "label": "共同记下药从何来",
            "result": "shared",
            "text": "几个人在同一份领药记录上按住了真名。"
          },
          {
            "label": "默许她悄悄把药送去",
            "result": "secret",
            "text": "药进了偏殿。苏婉清只留下一句天亮再问。"
          }
        ]
      }
    }
  },
  "opera_notice": {
    "title": "戏台下的异乡口音",
    "label": "",
    "bg": "submap_street",
    "cast": [
      "rom_actor",
      "rom_minister"
    ],
    "kind": "group",
    "bond": 0,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "梨园门前有人照着官府告示一字一顿地念。裴清晏望向柳惊鸿，说这一长篇规矩戏班只听懂了半句。",
        "choices": [
          {
            "label": "请柳惊鸿试唱一遍告示",
            "to": "a"
          },
          {
            "label": "先听戏班怎样理解禁约",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "戏台上几个字被连读成了另一件事。",
        "choices": [
          {
            "label": "请裴清晏当场改稿",
            "result": "merit",
            "text": "改过的告示唱得出也听得懂，当晚换挂在原处。"
          },
          {
            "label": "留下两份底稿核错字",
            "result": "proof",
            "text": "清晏给两份底稿写上誊录时辰，等次日复核。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "有人只听见要罚银，还有人以为得停演半年。",
        "choices": [
          {
            "label": "让两人共同写简明新稿",
            "result": "shared",
            "text": "官员和戏班各签了一次名字，新文稿贴到戏台入口。"
          },
          {
            "label": "请他们先保留今夜的一折",
            "result": "secret",
            "text": "来听戏的人坐了最后一轮，告示没有遮住戏单。"
          }
        ]
      }
    }
  },
  "gate_and_fortune": {
    "title": "夜禁与流星",
    "label": "",
    "bg": "observatory",
    "cast": [
      "rom_master",
      "dowager"
    ],
    "kind": "group",
    "bond": 0,
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "太后的人与国师在观星台争论落锁时辰。伺候佛堂的老人仍在拾一串断线的念珠。",
        "choices": [
          {
            "label": "留下帮老人拾珠",
            "to": "a"
          },
          {
            "label": "问国师是谁把流星写成灾异",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "宫人说那夜入台是为送一份想留给太后的平安话。",
        "choices": [
          {
            "label": "请太后亲自听完那句话",
            "result": "ally",
            "text": "太后听完平安话，准国师另写一份落锁例外。"
          },
          {
            "label": "私下归还串好的念珠",
            "result": "secret",
            "text": "珠串夜里悄悄还到了太后案上，未留旁人的名。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "值夜的记录只有方位，灾字出现在次日的抄纸上。",
        "choices": [
          {
            "label": "对照原记，当太后面改回",
            "result": "proof",
            "text": "灾异之说被撤，原始观测仍留在钦天监。"
          },
          {
            "label": "请双方共订夜禁与观测的时限",
            "result": "shared",
            "text": "从此夜班宫女和观星台都有了一张同样的时刻表。"
          }
        ]
      }
    }
  },
  "old_stove": {
    "title": "西苑临冬复查",
    "label": "赴西苑复查赈炭账",
    "bg": "submap_palace",
    "cast": [
      "rom_concubine",
      "maid_qingdai"
    ],
    "kind": "personal",
    "bond": 600,
    "requires": [
      "su_winter",
      "merit"
    ],
    "nodes": {
      "start": {
        "speaker": 0,
        "text": "入冬前，去年的领炭人陆续来补签。苏婉清留住一位病愈的宫女，问她今年愿不愿自己做账。",
        "choices": [
          {
            "label": "请她带领所有领炭人点数",
            "to": "a"
          },
          {
            "label": "让她先选是否接手",
            "to": "b"
          }
        ]
      },
      "a": {
        "speaker": 1,
        "text": "青黛把旧钥匙交给宫女，几位老宫人也愿来替她唱单。",
        "choices": [
          {
            "label": "让她与苏婉清一同署名",
            "result": "shared",
            "text": "从此炭账由到场的人共同作证，主位无须替谁遮掩。"
          },
          {
            "label": "先替她验实，以后再让她出面",
            "result": "proof",
            "text": "第一份由怯生生的宫女亲写的实账，被完整留了下来。"
          }
        ]
      },
      "b": {
        "speaker": 1,
        "text": "那名宫女把钥匙握了很久，终于说想先替病中的人守夜。",
        "choices": [
          {
            "label": "按她的心愿另择执事",
            "result": "secret",
            "text": "宫志没有强行填上她的名字，账房仍把炭火送到她手里。"
          },
          {
            "label": "替她请求一个月来试",
            "result": "merit",
            "text": "这个月最终点数无误。她留下来，成了宫中敢声张公道的执事。"
          }
        ]
      }
    }
  }
,
  imperial_lanterns: {
    title: '宫灯名册', label: '应下夜巡之后的问话', bg: 'submap_palace',
    cast: ['emperor', 'lu'], kind: 'audience', bond: 420,
    nodes: {
      start: { speaker: 0, text: '宫门禁夜后，皇帝发现名册上替他守了半年的老更卒竟列在新来的名字下面。', choices: [
        { label: '先问陆统领换值缘由', to: 'guard' },
        { label: '请皇帝随你去听更卒回话', to: 'listen' }
      ] },
      guard: { speaker: 1, text: '陆沉舟答老更卒早就病了，却怕年轻人丢差事，故一直由自己领着旧灯。', choices: [
        { label: '核旧簿，把过失归在交接上', result: 'proof', text: '宫门重新核过差牌，老更卒终于领到了补发的份银。' },
        { label: '替他请退，让他带旧灯回家', result: 'merit', text: '内侍拨了一份安老银。老人出门时，旧灯擦得格外亮。' }
      ] },
      listen: { speaker: 0, text: '天子听完，才转身问你：若有难处本该有人开口，怎么人人都愿等他点名？', choices: [
        { label: '同他商量留一条可直陈的路', result: 'ally', text: '翌日宫门新添呈词匣，无须先把话递给原来的值守。' },
        { label: '将老更卒的名留在原簿里', result: 'secret', text: '御批允守门人保留那页名簿，只给转接的人抄录。' }
      ] }
    }
  },
  imperial_reply: {
    title: '退回的封签', label: '为御前续核先前的值簿', bg: 'palace_hall',
    cast: ['emperor', 'maid_qingdai'], kind: 'audience', bond: 300, requires: ['night_questions', 'proof'],
    nodes: {
      start: { speaker: 0, text: '养心殿命你拆开先前封存的那份口供。署名是假的，袖中递来真印的人却还在宫中。', choices: [
        { label: '请验当日先后两枚印', to: 'letter' },
        { label: '先询问那位执事是否受迫', to: 'witness' }
      ] },
      letter: { speaker: 1, text: '青黛查到两枚印相隔整整一更。递印的人愿将原簿留给查案者。', choices: [
        { label: '请养心殿按原簿查明', result: 'proof', text: '两枚印的时辰都入了卷宗，案子从此按书面的证据审理。' },
        { label: '只请销去诬指，保全证人', result: 'secret', text: '御前撤掉了指向你的假口供，真正递印者没有被点名。' }
      ] },
      witness: { speaker: 1, text: '执事只肯站在帘外。他说后殿还有两人被逼照着同一个时辰认印。', choices: [
        { label: '请先给三人一处能独自答话的地方', result: 'merit', text: '值房轮流收下各人的笔录。三份原话终于没有相互遮盖。' },
        { label: '请帝王亲自听完执事所说', result: 'ally', text: '天子收起责问，只叫执事从头说起。这次没有人替他开口。' }
      ] }
    }
  }
,
  physician_witness: {
    title: '无名脉案', label: '陪温太医复核那张旧签', bg: 'hospital',
    cast: ['wen', 'maid_qingdai'], kind: 'personal', bond: 550, requires: ['wen_records', 'proof'],
    nodes: {
      start: { speaker: 0, text: '那枚旧签又被送回太医院。温叙白认得上面的印，署名却是另一人的。', choices: [
        { label: '让青黛先问病人是否愿意出面', to: 'consent' },
        { label: '把两份不同的脉案带到同一张案上', to: 'compare' }
      ] },
      consent: { speaker: 1, text: '病人愿将原话写下来，仍怕病情被人拿去说嘴。', choices: [
        { label: '封存署名，请温太医单独作证', result: 'ally', text: '温叙白应下了，只有医官复核时才能开封那张证词。' },
        { label: '准她撤回，另请药房稽核', result: 'secret', text: '青黛还了证词，药房照样把存签的出入查清。' }
      ] },
      compare: { speaker: 0, text: '末一页的日期被换过，原来的笔迹夹在封背里。', choices: [
        { label: '留下副件，将改日期的人请来问话', result: 'proof', text: '两份脉案都留在库中，后来谁来问也有档可查。' },
        { label: '当众逼问经手的药童', result: 'pressure', text: '药童只敢照抄旧词。此后太医院有人开始试探你的来意。' }
      ] }
    }
  },
  night_roster_return: {
    title: '落锁后的回信', label: '随陆统领再见那名值夜门卒', bg: 'submap_palace',
    cast: ['lu'], kind: 'personal', bond: 580, requires: ['lu_gate', 'ally'],
    nodes: {
      start: { speaker: 0, text: '当日留下的值单终于送到了。陆沉舟说，新写的那一行是门卒自己的名字。', choices: [
        { label: '问他愿不愿当面认领', to: 'ask' },
        { label: '先查有没有另一班见证人', to: 'check' }
      ] },
      ask: { speaker: 0, text: '他肯认领，也想知道兄长还能不能照旧当差。', choices: [
        { label: '请陆沉舟护住作证的人', result: 'ally', text: '你们一同安排了问话。门卒走出房门时，仍能回原岗。' },
        { label: '依他所求，把名字留在值房里', result: 'secret', text: '交接簿列明了缘由，只有值房留着他的亲笔签。' }
      ] },
      check: { speaker: 0, text: '另一班人记得灯是半刻前就灭了，登记的人却没在场。', choices: [
        { label: '让两班人分别补写事实', result: 'proof', text: '新簿按两班所见重新登记，旧案的问题终于说得清。' },
        { label: '先遣人补今晚门灯', result: 'merit', text: '门口入夜前补齐了灯。说到对簿的事，门卒终于敢自己开口。' }
      ] }
    }
  },
  reprise_bill: {
    title: '补演那一折', label: '赴梨园看旧角补演', bg: 'submap_street',
    cast: ['rom_actor'], kind: 'personal', bond: 620, requires: ['actor_understudy', 'ally'],
    nodes: {
      start: { speaker: 0, text: '柳惊鸿把新戏单摊开。上回让出的那个名字就写在第一栏，他问你要不要替小徒弟也留一行。', choices: [
        { label: '问师徒愿不愿并列登台', to: 'duet' },
        { label: '先拿两季戏账来对工钱', to: 'wages' }
      ] },
      duet: { speaker: 0, text: '台下有人只买旧角的账，小徒弟愿先唱过门。', choices: [
        { label: '让两人自己定下次序', result: 'shared', text: '两人在台上各唱半折，一同谢过前次替他们说话的人。' },
        { label: '请柳惊鸿给徒弟亲口报幕', result: 'ally', text: '柳惊鸿亲手落下第一声锣，把小徒弟的名字报给台下。' }
      ] },
      wages: { speaker: 0, text: '账上另有一笔润口银，原要付给卖力最多的人，却一直没有写名字。', choices: [
        { label: '叫全班照着戏单核实', result: 'proof', text: '账页后来被钉在后台，不必再猜钱落到了谁手里。' },
        { label: '请梨园先把欠付的工钱补齐', result: 'merit', text: '灯火点起前，戏班把几份拖欠的散银补发了。' }
      ] }
    }
  }
};
