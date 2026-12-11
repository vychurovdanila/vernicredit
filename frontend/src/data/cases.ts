// Shared case study data for the landing grid, modal and SEO pages.
// All fields are plain data so the same records can be reused by both
// the client components and the server-rendered /cases/[slug] pages.

export type CaseStoryStep = {
  // Short stage label shown on the timeline.
  label: string;
  // Human readable description of what happened at this stage.
  text: string;
  // Optional date marker for the timeline.
  date?: string;
};

export type CaseBankReply = {
  // Bank or insurer that sent the reply.
  from: string;
  // Verdict shown on the reply card.
  status: "rejected" | "approved" | "appealed";
  // The text of the reply (already anonymised).
  text: string;
};

// Data shape used by the proof-of-transfer card inside the modal and SEO page.
export type CaseReceiptPreview = {
  // Bank name shown on the receipt header.
  bankName: string;
  // Masked credit account number.
  accountMasked: string;
  // Operation title as it appears in the banking app.
  operation: string;
  // Masked receiver / crediting reference.
  referenceMasked: string;
  // Human readable date of the transfer.
  postedAt: string;
  // Incoming amount in rubles.
  amount: number;
};

export type CaseItem = {
  // URL slug used by /cases/[slug]. Must be url-safe and unique.
  slug: string;
  // Short bank / product label for the grid card.
  bank: string;
  // Credit type label.
  creditType: string;
  // Returned amount formatted for display (already includes the currency sign).
  amountReturned: string;
  // Duration of the whole procedure in days, displayed as a short label.
  days: string;
  // SEO / grid headline.
  title: string;
  // Short summary used on the grid card and meta description.
  summary: string;
  // Detailed timeline of the recovery procedure.
  storySteps: CaseStoryStep[];
  // Notes about the bank replies, including the initial template rejections.
  bankReplyNote: string;
  // Visual data for the proof-of-transfer receipt card.
  receiptPreviewData: CaseReceiptPreview;
};

export const CASES: CaseItem[] = [
  {
    slug: "t-bank-avtokredit-strahovanie-zhizni",
    bank: "Т-Банк",
    creditType: "Автокредит",
    amountReturned: "+184 000 ₽",
    days: "38 дней",
    title: "Возврат страхования жизни по автокредиту в Т-Банке",
    summary:
      "Клиент оформил автокредит и доплатил 184 000 ₽ за страхование жизни и здоровья. Банк дважды ответил шаблонным отказом, но после досудебной претензии и жалобы финуполномоченному деньги вернулись на карту.",
    storySteps: [
      {
        label: "Загрузка договора",
        date: "День 1",
        text: "Клиент загрузил страницу кредитного договора с суммой допуслуг через форму аудита и подтвердил банк-кредитор.",
      },
      {
        label: "Экспресс-аудит",
        date: "День 1",
        text: "Система распознала оплату страховой премии, включённую в тело кредита, и рассчитала вилку возврата.",
      },
      {
        label: "Первая претензия в банк",
        date: "День 4",
        text: "Отправлена юридически грамотная претензия по 353-ФЗ с требованием вернуть страховую премию на реквизиты заёмщика.",
      },
      {
        label: "Шаблонный отказ банка",
        date: "День 12",
        text: "Банк прислал стандартную отписку о добровольности услуги, рассчитывая, что клиент сдастся. Мы зафиксировали ответ и подготовили апелляцию.",
      },
      {
        label: "Апелляция и жалоба финуполномоченному",
        date: "День 20",
        text: "Направлена повторная претензия с расчётом и жалоба финансовому уполномоченному с приложением ответа банка.",
      },
      {
        label: "Зачисление средств",
        date: "День 38",
        text: "Банк исполнил требование и перевёл 184 000 ₽ на карту клиента.",
      },
    ],
    bankReplyNote:
      "На первое обращение банк прислал шаблонный отказ о добровольности страхования. Потребовалась повторная претензия и жалоба финансовому уполномоченному — именно настойчивость и второй этап переписки привели к возврату.",
    receiptPreviewData: {
      bankName: "Т-Банк",
      accountMasked: "•••• 7742",
      operation: "Возврат страховой премии",
      referenceMasked: "CR-•••••-1840",
      postedAt: "14 марта, 11:24",
      amount: 184000,
    },
  },
  {
    slug: "sberbank-potrebkredit-paket-uslug",
    bank: "Сбербанк",
    creditType: "Потребительский кредит",
    amountReturned: "+96 500 ₽",
    days: "22 дня",
    title: "Взыскание пакета допуслуг по потребкредиту в Сбербанке",
    summary:
      "Потребительский кредит включал комиссию за пакет дополнительных услуг и страховую премию. Банк отказывал в возврате по телефону, но письменная претензия изменила результат.",
    storySteps: [
      {
        label: "Ввод параметров",
        date: "День 1",
        text: "Клиент не нашёл договор и оформил аудит по параметрам: тип кредита, сумма и банк.",
      },
      {
        label: "Расчёт вилки возврата",
        date: "День 1",
        text: "Система оценила возврат от 96 500 ₽ до 154 000 ₽ и предложила загрузить фото страницы с допуслугами.",
      },
      {
        label: "Претензия в банк",
        date: "День 5",
        text: "Подготовлена и отправлена претензия с требованием вернуть комиссию за пакет услуг и часть страховой премии.",
      },
      {
        label: "Отказ по телефону",
        date: "День 9",
        text: "Банк сообщил об отказе в устной форме. Наш юрист зафиксировал обращение и перевёл переписку в письменный вид.",
      },
      {
        label: "Зачисление средств",
        date: "День 22",
        text: "После письменного требования банк вернул 96 500 ₽ на счёт заёмщика.",
      },
    ],
    bankReplyNote:
      "Банк сначала отказал по телефону, рассчитывая на то, что клиент не будет доводить дело до письменной претензии. Мы перевели коммуникацию в юридически значимый формат и добились возврата.",
    receiptPreviewData: {
      bankName: "Сбербанк",
      accountMasked: "•••• 3318",
      operation: "Возврат комиссии за пакет услуг",
      referenceMasked: "SB-•••••-9650",
      postedAt: "2 апреля, 09:41",
      amount: 96500,
    },
  },
  {
    slug: "vtb-avtokredit-karta-pomoshchi",
    bank: "ВТБ",
    creditType: "Автокредит",
    amountReturned: "+240 000 ₽",
    days: "54 дня",
    title: "Возврат карты помощи на дорогах и страхования в ВТБ",
    summary:
      "Самый сложный кейс: банк дважды ответил отказом и ссылался на подписанное заявление. Настойчивость, три итерации претензий и жалоба финуполномоченному вернули 240 000 ₽.",
    storySteps: [
      {
        label: "Загрузка договора",
        date: "День 1",
        text: "Клиент загрузил фото договора автокредита со страницей дополнительных услуг.",
      },
      {
        label: "Экспресс-аудит",
        date: "День 1",
        text: "Алгоритм определил стоимость карты помощи на дорогах и опционного страхования, рассчитал вилку возврата.",
      },
      {
        label: "Первая претензия",
        date: "День 6",
        text: "Отправлена претензия о возврате навязанных допуслуг по 353-ФЗ.",
      },
      {
        label: "Первый отказ банка",
        date: "День 18",
        text: "Банк прислал шаблонный отказ, ссылаясь на добровольность подписания заявления.",
      },
      {
        label: "Вторая претензия (апелляция)",
        date: "День 27",
        text: "Подготовлена апелляция с правовым обоснованием и расчётом суммы, возвращаемой пропорционально сроку.",
      },
      {
        label: "Второй отказ и жалоба финуполномоченному",
        date: "День 40",
        text: "После повторного отказа направлена жалоба финансовому уполномоченному с приложением всей переписки.",
      },
      {
        label: "Зачисление средств",
        date: "День 54",
        text: "Банк вернул 240 000 ₽ на карту клиента.",
      },
    ],
    bankReplyNote:
      "Этот кейс потребовал максимум настойчивости: два шаблонных отказа, апелляция и жалоба финансовому уполномоченному. Мы не оставили клиента один на один с отписками и довели переписку до возврата.",
    receiptPreviewData: {
      bankName: "ВТБ",
      accountMasked: "•••• 9021",
      operation: "Возврат за карту помощи на дорогах",
      referenceMasked: "VTB-•••••-2400",
      postedAt: "28 апреля, 15:07",
      amount: 240000,
    },
  },
];

// Helper used by the SEO page to resolve a single case by its slug.
export function getCaseBySlug(slug: string): CaseItem | undefined {
  return CASES.find((item) => item.slug === slug);
}

