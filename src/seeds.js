/* ==========================================================================
   Dear Stranger — seed postcards
   Sixteen cards written for this project, in four languages. Each keeps its
   original language and hand-written translations, so the "show translation"
   toggle never has to call a translation service.
   ========================================================================== */
window.DS = window.DS || {};
window.DS.SEEDS = [
  {
    id: "s01", mailbox: "unsaid", art: "letters-over-water", stamp: "crane", lang: "ko",
    from: { name: "지우", city: "Seoul", country: "Korea" }, date: "2026-11-12",
    text: {
      ko: "아버지한테 십 년째 못 한 말이 있어요. '그때 미안하다고 하지 그랬어.' 다음에 만나면, 이번엔 꼭 꺼낼게요.",
      en: "There is something I haven't said to my father in ten years: 'I should have said sorry back then.' Next time we meet, I will."
    }
  },
  {
    id: "s02", mailbox: "unsaid", art: "rain-window", stamp: "blossom", lang: "ja",
    from: { name: "Mina", city: "Tokyo", country: "Japan" }, date: "2026-11-18",
    text: {
      ja: "言えなかった「さみしかった」を、雨の音にまぎれてここに置いていきます。読んでくれて、ありがとう。",
      ko: "하지 못했던 '외로웠어'를 빗소리에 섞어 여기 두고 갑니다. 읽어 줘서 고마워요.",
      en: "I'm leaving the 'I was lonely' I couldn't say, folded into the sound of the rain. Thank you for reading it."
    }
  },
  {
    id: "s03", mailbox: "unsaid", art: "dawn-field", stamp: "swallow", lang: "en",
    from: { name: "Niamh", city: "Galway", country: "Ireland" }, date: "2026-11-03",
    text: {
      en: "I never told her I kept the ticket from that night bus. It's still in my wallet, soft at the edges.",
      ko: "그날 밤버스 표를 아직도 갖고 있다고, 그 애한테는 말 못 했어요. 지갑 속에서 모서리가 다 닳았어요."
    }
  },
  {
    id: "s04", mailbox: "unsaid", art: "lighthouse", stamp: "lighthouse", lang: "en",
    from: { name: "Inês", city: "Lisbon", country: "Portugal" }, date: "2026-11-24",
    text: {
      en: "I search the address sometimes. I never get past the first line of a message. This card is the closest I've come.",
      ko: "가끔 그 주소를 검색해요. 메시지 첫 줄을 넘어간 적은 없지만요. 이 엽서가 제가 가 본 가장 먼 곳이에요."
    }
  },
  {
    id: "s05", mailbox: "night", art: "letters-over-water", stamp: "cat", lang: "ko",
    from: { name: "", city: "Incheon", country: "Korea" }, date: "2026-11-27",
    text: {
      ko: "오늘 회사에서 별일 아닌 일로 울 뻔했어요. 아무한테도 말 못 하고 베란다에 나와 서 있어요. 달이 밝아서 다행이에요.",
      en: "I almost cried at work today over nothing at all. I couldn't tell anyone, so I'm standing on the balcony. Good thing the moon is bright."
    }
  },
  {
    id: "s06", mailbox: "night", art: "rain-window", stamp: "teacup", lang: "es",
    from: { name: "Lucía", city: "Madrid", country: "Spain" }, date: "2026-11-21",
    text: {
      es: "Hoy he fingido estar bien doce veces. La última fue por teléfono, con mi madre. Ojalá estuvieras aquí para tomar un café conmigo.",
      ko: "오늘 열두 번 '괜찮아'라고 거짓말했어요. 마지막은 엄마와의 통화에서요. 여기 있었으면 같이 커피 마셨을 텐데.",
      en: "Today I pretended to be fine twelve times. The last was on the phone with my mother. I wish you were here to have coffee with me."
    }
  },
  {
    id: "s07", mailbox: "night", art: "lighthouse", stamp: "moon", lang: "en",
    from: { name: "Thandi", city: "Cape Town", country: "South Africa" }, date: "2026-11-09",
    text: {
      en: "The light still turns every eight seconds. I count it when I can't sleep. Somehow it makes the night feel less endless.",
      ko: "등대 불빛은 8초마다 한 바퀴 돌아요. 잠이 안 올 때 그걸 세요. 그런데 그렇게 세다 보면 밤이 조금은 짧아집니다."
    }
  },
  {
    id: "s08", mailbox: "night", art: "dawn-field", stamp: "compass", lang: "ko",
    from: { name: "", city: "Daegu", country: "Korea" }, date: "2026-11-15",
    text: {
      ko: "새벽 네 시예요. 엄마가 나아지길 바라면서도, 동시에 도망가고 싶어요. 이 마음을 아는 사람이 세상에 한 명쯤은 있겠죠.",
      en: "It's 4 a.m. I'm praying my mother gets better and wanting to run away at the same time. Surely one person in the world knows this feeling."
    }
  },
  {
    id: "s09", mailbox: "future", art: "dawn-field", stamp: "sprout", lang: "ko",
    from: { name: "하람", city: "Jeju", country: "Korea" }, date: "2026-11-05",
    text: {
      ko: "일 년 뒤의 나에게. 아직 그 회사를 그만두지 않았더라도 괜찮아. 대신 매일 아침 밥은 꼭 챙겨 먹자.",
      en: "To me, one year from now: it's okay if you haven't left that job yet. Just promise me you'll eat breakfast every morning."
    }
  },
  {
    id: "s10", mailbox: "future", art: "lighthouse", stamp: "keys", lang: "es",
    from: { name: "Tomás", city: "Valparaíso", country: "Chile" }, date: "2026-11-19",
    text: {
      es: "Querido yo de treinta: espero que sigas mirando el mar como si fuera la primera vez. Y que no te hayas olvidado de cantar.",
      ko: "서른 살의 나에게. 바다를 처음 보는 사람처럼 계속 바라보고 있길. 노래 부르는 것도 잊지 않았길.",
      en: "Dear me at thirty: I hope you still look at the sea as if for the first time. And that you haven't forgotten how to sing."
    }
  },
  {
    id: "s11", mailbox: "future", art: "letters-over-water", stamp: "plane", lang: "en",
    from: { name: "Ali", city: "Manchester", country: "UK" }, date: "2026-11-26",
    text: {
      en: "I'm writing this on the worst night of the year so far, to remind myself that I once hoped. Keep going, idiot.",
      ko: "올해 최악의 밤에 이걸 써요. '나도 한때는 바랐다'는 걸 스스로에게 남기려고요. 계속 가자, 이 바보야."
    }
  },
  {
    id: "s12", mailbox: "future", art: "rain-window", stamp: "bicycle", lang: "en",
    from: { name: "June", city: "Vancouver", country: "Canada" }, date: "2026-10-30",
    text: {
      en: "To myself at forty: I hope you still write letters. I hope you kept the stupid little red notebook. I hope you're kind.",
      ko: "마흔 살의 나에게. 아직 편지를 쓰고 있길. 그 바보 같은 빨간 수첩도 버리지 않았길. 그리고 다정한 사람이 되어 있길."
    }
  },
  {
    id: "s13", mailbox: "faraway", art: "rain-window", stamp: "crane", lang: "ja",
    from: { name: "Haru", city: "Kyoto", country: "Japan" }, date: "2026-11-23",
    text: {
      ja: "旅の三日目、知らない町の窓辺で。あなたの街は今、どんな天気ですか。よかったら教えてください。",
      ko: "여행 사흘째, 모르는 동네 창가에서. 당신의 도시는 지금 날씨가 어떤가요. 괜찮다면 알려 주세요.",
      en: "Third day of my trip, by a window in a town I don't know. What's the weather like in your city right now? Tell me, if you'd like."
    }
  },
  {
    id: "s14", mailbox: "faraway", art: "lighthouse", stamp: "whale", lang: "en",
    from: { name: "Björn", city: "Reykjavík", country: "Iceland" }, date: "2026-11-22",
    text: {
      en: "From a harbour where the wind never stops. There is a light on the water that belongs to nobody. I thought you should know.",
      ko: "바람이 그치지 않는 항구에서. 물 위에 아무에게도 속하지 않은 불빛이 있어요. 이건 당신이 알아야 할 것 같았어요."
    }
  },
  {
    id: "s15", mailbox: "faraway", art: "dawn-field", stamp: "cactus", lang: "ko",
    from: { name: "민", city: "Busan", country: "Korea" }, date: "2026-11-08",
    text: {
      ko: "기차 타고 두 시간. 처음 보는 바다가 이렇게 반가울 줄 몰랐어요. 오늘은 아무 계획 없이 걷기만 했습니다.",
      en: "Two hours by train. I didn't know an unfamiliar sea could feel this welcome. Today I made no plans at all — I only walked."
    }
  },
  {
    id: "s16", mailbox: "faraway", art: "letters-over-water", stamp: "blossom", lang: "es",
    from: { name: "Sol", city: "Buenos Aires", country: "Argentina" }, date: "2026-11-16",
    text: {
      es: "Desde un balcón del sexto piso, en una ciudad enorme. Hoy llueve y el edificio de enfrente tiene una ventana encendida. Como la mía.",
      ko: "거대한 도시, 6층 발코니에서. 오늘은 비가 오고 맞은편 건물에도 불 켜진 창이 하나 있어요. 내 창문처럼요.",
      en: "From a sixth-floor balcony in an enormous city. It's raining today, and the building across the street has one lit window. Like mine."
    }
  }
];

/* ---------------------------------------------------------------------------
   The letter inside the sealed envelope on the opening screen.
   Four strangers, four cities, each with the local time it was written.
   Which one is waiting tonight follows the date, like the sealed note, so
   the first screen changes from night to night without a server.
   ------------------------------------------------------------------------- */
window.DS.OPENERS = [
  {
    id: "s13", city: "Kyoto",
    time: { en: "01:42 AM", ko: "새벽 1시 42분" }, short: "01:42",
    teaser: {
      en: "What's the weather like in your city right now?",
      ko: "당신의 도시는 지금, 날씨가 어떤가요."
    }
  },
  {
    id: "s04", city: "Lisbon",
    time: { en: "03:15 AM", ko: "새벽 3시 15분" }, short: "03:15",
    teaser: {
      en: "I search the address sometimes.",
      ko: "가끔, 그 주소를 검색해요."
    }
  },
  {
    id: "s14", city: "Reykjavík",
    time: { en: "12:26 AM", ko: "자정 12시 26분" }, short: "00:26",
    teaser: {
      en: "There is a light on the water that belongs to nobody.",
      ko: "물 위에, 아무에게도 속하지 않은 불빛이 있어요."
    }
  },
  {
    id: "s07", city: "Cape Town",
    time: { en: "02:07 AM", ko: "새벽 2시 7분" }, short: "02:07",
    teaser: {
      en: "The light still turns every eight seconds.",
      ko: "등대 불빛은 8초마다 한 바퀴 돌아요."
    }
  }
];
