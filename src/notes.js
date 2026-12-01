/* ==========================================================================
   Dear Stranger — tonight's sealed note
   Thirty-two lines and thirty-two questions, written for this project in
   Korean and English. One is unsealed per night, chosen by the date alone,
   so every visitor on the same night reads the same sentence and it changes
   when the date does.
   ========================================================================== */
window.DS = window.DS || {};
window.DS.NOTES = [
  {
    id: "n01",
    ko: "오늘 하루도, 아무 일도 없이 지나가지 않았어요.",
    qko: "오늘 가장 조용했던 순간은 언제였나요?",
    en: "Today did not pass you by empty-handed.",
    qen: "When was the quietest moment of your day?"
  },
  {
    id: "n02",
    ko: "지친 사람에게는 아무 말도 필요 없을 때가 있어요. 이 문장이 그런 밤이면 좋겠어요.",
    qko: "지금 가장 하고 싶은 말은 무엇인가요?",
    en: "Some nights a tired person needs no words at all. I hope this is one of those nights.",
    qen: "What is the one thing you most want to say right now?"
  },
  {
    id: "n03",
    ko: "당신이 오늘 견딘 일을 아는 사람이 아무도 없어도, 이 엽서는 알고 있어요.",
    qko: "아무도 모르게 견딘 일이 있나요?",
    en: "Even if nobody knows what you carried today, this postcard does.",
    qen: "What did you carry today without telling anyone?"
  },
  {
    id: "n04",
    ko: "밤은 대답을 요구하지 않아요. 그냥 여기 있어 주면 돼요.",
    qko: "오늘 밤, 무엇이 당신을 여기까지 데려왔나요?",
    en: "Night asks for no answer. It only asks you to stay a while.",
    qen: "What brought you all the way to tonight?"
  },
  {
    id: "n05",
    ko: "잘한 일과 버틴 일은 달라요. 오늘은 버틴 쪽에 표를 주고 싶어요.",
    qko: "오늘 스스로에게 해 주고 싶은 말은 무엇인가요?",
    en: "Doing well and holding on are different things. Tonight I vote for holding on.",
    qen: "What would you like to say to yourself tonight?"
  },
  {
    id: "n06",
    ko: "달이 반쯤일 때도 밤은 충분히 밝아요.",
    qko: "완벽하지 않아도 괜찮았던 순간이 있었나요?",
    en: "A half moon still lights the whole way home.",
    qen: "When was it enough today, even if it wasn't perfect?"
  },
  {
    id: "n07",
    ko: "누군가에게는 오늘 당신의 작은 친절이 전부였을지도 몰라요.",
    qko: "오늘 누군가에게 건넨 작은 것이 있나요?",
    en: "For someone, your small kindness today may have been everything.",
    qen: "What small thing did you hand to someone today?"
  },
  {
    id: "n08",
    ko: "울고 싶은 날에는 울어도 돼요. 이 엽서는 젖어도 괜찮아요.",
    qko: "오늘 참았던 마음이 있나요?",
    en: "You may cry on the days you need to. This card does not mind getting wet.",
    qen: "What did you hold back today?"
  },
  {
    id: "n09",
    ko: "내일의 나는 오늘의 나를 탓하지 않을 거예요.",
    qko: "내일의 나에게 한마디 남긴다면?",
    en: "Tomorrow's you will not blame today's you.",
    qen: "What would you leave for the you of tomorrow?"
  },
  {
    id: "n10",
    ko: "아무에게도 말하지 않은 하루도 기록될 자격이 있어요.",
    qko: "오늘 처음으로 생각한 것이 있나요?",
    en: "A day you told nobody about still deserves to be remembered.",
    qen: "What did you think about for the first time today?"
  },
  {
    id: "n11",
    ko: "멀리서 온 안부는 가까운 말보다 오래 남기도 해요.",
    qko: "요즘 가장 듣고 싶은 말은 무엇인가요?",
    en: "A hello from far away can outlast the ones said up close.",
    qen: "What do you most want to hear these days?"
  },
  {
    id: "n12",
    ko: "당신이 지금 서 있는 자리에서, 밤하늘은 한 번도 빠지지 않고 이어졌어요.",
    qko: "오늘 밤하늘을 올려다본 적 있나요?",
    en: "Above where you are standing, the night sky has never once failed to arrive.",
    qen: "Did you look up at the sky today?"
  },
  {
    id: "n13",
    ko: "서두르지 않아도 돼요. 이 우체통은 오늘도 열려 있어요.",
    qko: "미뤄 둔 말이 있나요?",
    en: "There is no hurry. This postbox is open tonight, too.",
    qen: "Is there something you have been putting off saying?"
  },
  {
    id: "n14",
    ko: "누구에게도 설명하지 않아도 되는 마음이 있어요.",
    qko: "설명하고 싶지 않은 마음이 있나요?",
    en: "Some feelings do not owe anyone an explanation.",
    qen: "Is there a feeling you would rather not explain?"
  },
  {
    id: "n15",
    ko: "하루의 끝에 서 있는 사람에게는 '끝' 대신 '여기까지 왔네요'라고 말해 주고 싶어요.",
    qko: "오늘 어디까지 왔나요?",
    en: "To anyone standing at the end of a day, I would rather say: you made it here.",
    qen: "How far did you come today?"
  },
  {
    id: "n16",
    ko: "당신이 쓴 문장을 누군가는 두 번 읽을 거예요.",
    qko: "누군가에게 들려주고 싶은 문장이 있나요?",
    en: "Someone will read your sentence twice.",
    qen: "Is there a sentence you want someone to hear?"
  },
  {
    id: "n17",
    ko: "잘 모르겠는 채로 하루를 마쳐도 괜찮아요.",
    qko: "오늘 답을 찾지 못한 질문이 있나요?",
    en: "It is all right to end a day without understanding it.",
    qen: "What question did today leave unanswered?"
  },
  {
    id: "n18",
    ko: "기억나지 않는 하루도 당신 안에 남아 있어요.",
    qko: "오늘의 색을 하나 고른다면 어떤 색인가요?",
    en: "Even a day you cannot remember stays somewhere inside you.",
    qen: "If today had a colour, which would it be?"
  },
  {
    id: "n19",
    ko: "아직 아무것도 끝나지 않았어요. 달도 지금 차오르는 중이니까요.",
    qko: "지금 조금씩 커지고 있는 것은 무엇인가요?",
    en: "Nothing has ended yet. The moon is still filling.",
    qen: "What is quietly growing in you right now?"
  },
  {
    id: "n20",
    ko: "오늘을 견딘 방식이 서툴렀어도, 견뎠다는 사실은 변하지 않아요.",
    qko: "오늘은 어떻게 버텼나요?",
    en: "However clumsily you got through today, you still got through it.",
    qen: "How did you hold on today?"
  },
  {
    id: "n21",
    ko: "밤에만 떠오르는 생각들은 아침에 사라지기도 해요. 오늘 밤은 그냥 흘려보내도 돼요.",
    qko: "밤에만 떠오르는 생각이 있나요?",
    en: "Thoughts that come only at night often leave by morning. Tonight, you may simply let them pass.",
    qen: "What thought only comes to you at night?"
  },
  {
    id: "n22",
    ko: "누군가의 엽서 한 장이 오늘 당신을 붙잡아 줄지도 몰라요.",
    qko: "오늘 힘이 되었던 것은 무엇인가요?",
    en: "One stranger's postcard may be what holds you up tonight.",
    qen: "What gave you strength today?"
  },
  {
    id: "n23",
    ko: "당신의 하루는 생각보다 조금 더 길어요. 그 안에 숨어 있는 것들을 세어 봐요.",
    qko: "오늘 작지만 좋았던 일 하나는?",
    en: "Your day is a little longer than you think. Count what is hiding in it.",
    qen: "What is one small good thing from today?"
  },
  {
    id: "n24",
    ko: "아무 일 없는 저녁도 잘 보낸 저녁이에요.",
    qko: "오늘 저녁은 어떻게 보냈나요?",
    en: "An evening with nothing in it is still an evening well spent.",
    qen: "How did you spend this evening?"
  },
  {
    id: "n25",
    ko: "말하지 않은 것들도 당신의 일부예요.",
    qko: "오늘 하지 않은 말이 있나요?",
    en: "The things you did not say are part of you, too.",
    qen: "What did you leave unsaid today?"
  },
  {
    id: "n26",
    ko: "지금 이 글을 읽고 있는 사람이 당신 말고도 있다는 걸 기억해요.",
    qko: "지금 이 시간에 깨어 있는 사람에게 한마디?",
    en: "Remember that someone else is reading this at the same hour.",
    qen: "What would you say to whoever is awake right now?"
  },
  {
    id: "n27",
    ko: "내일이 오지 않았으면 하는 밤도 결국 아침이 와요. 그 아침이 조금 부드럽기를.",
    qko: "내일 아침 가장 먼저 하고 싶은 일은?",
    en: "Even on nights you wish would not end, morning comes. May it be a gentle one.",
    qen: "What will you do first tomorrow morning?"
  },
  {
    id: "n28",
    ko: "당신은 오늘 누군가에게 낯선 사람이었고, 그래서 조금 더 편했을 거예요.",
    qko: "낯선 사람에게만 할 수 있는 말이 있나요?",
    en: "Today you were a stranger to someone, and that made it a little easier.",
    qen: "Is there something you can only say to a stranger?"
  },
  {
    id: "n29",
    ko: "슬픔이 오래 머무는 사람일수록, 다정함도 오래 간직해요.",
    qko: "오늘 다정했던 순간이 있나요?",
    en: "People who carry sorrow a long time also keep their tenderness a long time.",
    qen: "When were you tender today?"
  },
  {
    id: "n30",
    ko: "지친 마음에 필요한 건 대개 거창한 게 아니에요. 따뜻한 물 한 잔, 창문 하나.",
    qko: "오늘 나를 돌본 일이 있나요?",
    en: "A tired heart rarely needs anything grand. A warm glass of water. One open window.",
    qen: "How did you look after yourself today?"
  },
  {
    id: "n31",
    ko: "여기까지 읽었다면, 오늘 밤은 당신 편이에요.",
    qko: "오늘 하루 중 지우고 싶은 장면이 있나요?",
    en: "If you have read this far, tonight is on your side.",
    qen: "Is there a scene from today you wish you could erase?"
  },
  {
    id: "n32",
    ko: "하루가 끝났다는 건, 내일이 시작될 자리가 생겼다는 뜻이에요.",
    qko: "내일의 나에게 남길 첫 문장은?",
    en: "That a day has ended only means tomorrow has a place to begin.",
    qen: "What is the first sentence you would leave for tomorrow?"
  }
];
