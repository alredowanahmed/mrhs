export type Language = 'bn' | 'en';

export interface SchoolDictionary {
  institution: {
    name: string;
    subname: string;
    eiinLabel: string;
    eiinValue: string;
    boardCodeLabel: string;
    boardCodeValue: string;
    estYearLabel: string;
    estYearValue: string;
    boardLabel: string;
    boardValue: string;
    location: string;
    fullAddress: string;
    campusAreaLabel: string;
    campusAreaValue: string;
    shiftLabel: string;
    shiftValue: string;
    genderLabel: string;
    genderValue: string;
  };
  nav: {
    home: string;
    about: string;
    history: string;
    academics: string;
    admissions: string;
    facilities: string;
    teachers: string;
    administration: string;
    notices: string;
    gallery: string;
    downloads: string;
    contact: string;
    adminPortal: string;
    skipToContent: string;
  };
  hero: {
    tagline: string;
    headline: string;
    subheadline: string;
    exploreBtn: string;
    noticesBtn: string;
    verifiedBadge: string;
  };
  notices: {
    sectionTitle: string;
    sectionSubtitle: string;
    viewAll: string;
    allFilter: string;
    academicFilter: string;
    examFilter: string;
    admissionFilter: string;
    adminFilter: string;
    emergencyFilter: string;
    publishedOn: string;
    downloadPdf: string;
    emptyNotice: string;
    emptyFilteredNotice: string;
    latestCirculars: string;
  };
  about: {
    sectionTitle: string;
    sectionSubtitle: string;
    heritageBadge: string;
    historyTitle: string;
    historyText1: string;
    historyText2: string;
    foundersConflictNotice: string;
    narrativeATitle: string;
    narrativeABody: string;
    narrativeBTitle: string;
    narrativeBBody: string;
    missionTitle: string;
    missionBody: string;
    visionTitle: string;
    visionBody: string;
    coreValuesTitle: string;
    values: {
      integrity: string;
      discipline: string;
      excellence: string;
      citizenship: string;
    };
  };
  academics: {
    sectionTitle: string;
    sectionSubtitle: string;
    scopeLabel: string;
    scopeValue: string;
    curriculumLabel: string;
    curriculumValue: string;
    mediumLabel: string;
    mediumValue: string;
    streamsTitle: string;
    scienceTitle: string;
    scienceDesc: string;
    commerceTitle: string;
    commerceDesc: string;
    humanitiesTitle: string;
    humanitiesDesc: string;
    gradingTitle: string;
    gradingDesc: string;
  };
  admissions: {
    sectionTitle: string;
    sectionSubtitle: string;
    noticeHeader: string;
    eligibilityTitle: string;
    classesAvailable: string;
    processTitle: string;
    step1Title: string;
    step1Desc: string;
    step2Title: string;
    step2Desc: string;
    step3Title: string;
    step3Desc: string;
    requiredDocsTitle: string;
    doc1: string;
    doc2: string;
    doc3: string;
    doc4: string;
    lotteryNote: string;
    applyGovtPortal: string;
  };
  facilities: {
    sectionTitle: string;
    sectionSubtitle: string;
    labTitle: string;
    labDesc: string;
    computerLabTitle: string;
    computerLabDesc: string;
    libraryTitle: string;
    libraryDesc: string;
    fieldTitle: string;
    fieldDesc: string;
    minarTitle: string;
    minarDesc: string;
    multimediaTitle: string;
    multimediaDesc: string;
    coCurricularSectionTitle: string;
    coCurricularSectionSubtitle: string;
    debatingTitle: string;
    debatingDesc: string;
    coCurricularTitle: string;
    coCurricularDesc: string;
    englishOlympiadTitle: string;
    englishOlympiadDesc: string;
    mathOlympiadTitle: string;
    mathOlympiadDesc: string;
    scoutsTitle: string;
    scoutsDesc: string;
  };
  administration: {
    sectionTitle: string;
    sectionSubtitle: string;
    governanceTitle: string;
    governanceDesc: string;
    verificationNotice: string;
    headTeacherRole: string;
    committeeRole: string;
    statusUpdating: string;
    statutoryNote: string;
  };
  gallery: {
    sectionTitle: string;
    sectionSubtitle: string;
    photoTab: string;
    videoTab: string;
    officialCrestTitle: string;
    officialCrestDesc: string;
    campusLifeTitle: string;
    sportsTitle: string;
    eventsTitle: string;
    emptyMedia: string;
  };
  downloads: {
    sectionTitle: string;
    sectionSubtitle: string;
    syllabusTab: string;
    routineTab: string;
    formsTab: string;
    calendarTab: string;
    fileNameCol: string;
    categoryCol: string;
    fileSizeCol: string;
    actionCol: string;
    downloadBtn: string;
    emptyDownloads: string;
  };
  contact: {
    sectionTitle: string;
    sectionSubtitle: string;
    addressHeader: string;
    phoneHeader: string;
    emailHeader: string;
    phoneValue: string;
    emailValue: string;
    facebookUrl: string;
    hoursHeader: string;
    hoursValue: string;
    formTitle: string;
    nameLabel: string;
    emailLabel: string;
    phoneLabel: string;
    subjectLabel: string;
    messageLabel: string;
    submitBtn: string;
    submitting: string;
    successMsg: string;
    errorMsg: string;
    locationNote: string;
    googleMapsBtn: string;
  };
  accessibility: {
    contrastLabel: string;
    contrastNormal: string;
    contrastHigh: string;
    textSizeLabel: string;
    textNormal: string;
    textLarge: string;
    textXLarge: string;
    langSwitch: string;
  };
  admin: {
    loginTitle: string;
    loginSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    signInBtn: string;
    signOutBtn: string;
    dashboardTitle: string;
    overviewTab: string;
    noticesTab: string;
    messagesTab: string;
    totalNotices: string;
    totalDownloads: string;
    totalInquiries: string;
    newNoticeBtn: string;
    saveBtn: string;
    cancelBtn: string;
    deleteBtn: string;
    noPermission: string;
  };
}

export const dictionaries: Record<Language, SchoolDictionary> = {
  bn: {
    institution: {
      name: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
      subname: 'ঐতিহ্যবাহী বিদ্যাপীঠ, বন্দর, নারায়ণগঞ্জ',
      eiinLabel: 'ইআইআইএন (EIIN)',
      eiinValue: '১১২৩৮০',
      boardCodeLabel: 'পরীক্ষা কেন্দ্র কোড',
      boardCodeValue: '৮৪৮ (বন্দর)',
      estYearLabel: 'প্রতিষ্ঠিত',
      estYearValue: '১৯৩৭ খ্রিষ্টাব্দ',
      boardLabel: 'শিক্ষা বোর্ড',
      boardValue: 'মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকা',
      location: 'মদনপুর, বন্দর, নারায়ণগঞ্জ',
      fullAddress: 'মদনপুর বাসস্ট্যান্ড সংলগ্ন, ঢাকা-চট্টগ্রাম মহাসড়ক, বন্দর, নারায়ণগঞ্জ - ১৪১১',
      campusAreaLabel: 'ক্যাম্পাস আয়তন',
      campusAreaValue: '৪.৫০ একর (প্রায়)',
      shiftLabel: 'শিফট',
      shiftValue: 'দিবা ও প্রভাতী (একক প্রাতিষ্ঠানিক প্রশাসন)',
      genderLabel: 'শিক্ষা পদ্ধতি',
      genderValue: 'সহশিক্ষা (Co-educational)'
    },
    nav: {
      home: 'মূলপাতা',
      about: 'পরিচিতি ও ইতিহাস',
      history: 'ঐতিহ্য ও দলিল',
      academics: 'শিক্ষা কার্যক্রম',
      admissions: 'ভর্তি আবেদন',
      facilities: 'ক্যাম্পাস ও সুবিধা',
      teachers: 'শিক্ষক মণ্ডলী',
      administration: 'প্রশাসন ও পর্ষদ',
      notices: 'নোটিশ বোর্ড',
      gallery: 'ফটোগ্যালারি ও ভিডিও',
      downloads: 'ডাউনলোড কর্নার',
      contact: 'যোগাযোগ',
      adminPortal: 'অ্যাডমিন পোর্টাল',
      skipToContent: 'সরাসরি মূল অংশে যান'
    },
    hero: {
      tagline: 'জ্ঞান, শৃঙ্খলা ও মানবিকতার আলোকবর্তিকা · স্থাপিত ১৯৩৭',
      headline: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়',
      subheadline: 'প্রায় ৯ দশকের ঐতিহ্যবাহী শিক্ষা প্রতিষ্ঠান। আধুনিক যুগোপযোগী শিক্ষা ও নৈতিক মূল্যবোধে আলোকিত নাগরিক গঠনে নিবেদিতপ্রাণ।',
      exploreBtn: 'বিদ্যালয় পরিচিতি',
      noticesBtn: 'জরুরি নোটিশ দেখুন',
      verifiedBadge: 'সরকারি ও বোর্ড অনুমোদিত শিক্ষা প্রতিষ্ঠান'
    },
    notices: {
      sectionTitle: 'নোটিশ বোর্ড ও প্রাতিষ্ঠানিক প্রজ্ঞাপন',
      sectionSubtitle: 'বিদ্যালয়ের সাম্প্রতিক পরীক্ষা, ভর্তি ও একাডেমিক ঘোষণা',
      viewAll: 'সকল বিজ্ঞপ্তি',
      allFilter: 'সকল',
      academicFilter: 'একাডেমিক',
      examFilter: 'পরীক্ষা সংক্রান্ত',
      admissionFilter: 'ভর্তি বিজ্ঞপ্তি',
      adminFilter: 'প্রশাসনিক',
      emergencyFilter: 'জরুরি',
      publishedOn: 'প্রকাশের তারিখ',
      downloadPdf: 'পিডিএফ ডাউনলোড',
      emptyNotice: 'বর্তমানে কোন নতুন বিজ্ঞপ্তি নেই। নিয়মিত আপডেটের জন্য চোখ রাখুন।',
      emptyFilteredNotice: 'এই বিভাগে বর্তমানে কোনো প্রজ্ঞাপন পাওয়া যায়নি।',
      latestCirculars: 'সর্বশেষ পরিপত্র'
    },
    about: {
      sectionTitle: 'ঐতিহ্য ও প্রাতিষ্ঠানিক ইতিহাস',
      sectionSubtitle: '১৯৩৭ সাল থেকে নারায়ণগঞ্জের বন্দর উপজেলার বিদ্যাপীঠ হিসেবে অগ্রযাত্রার গৌরবোজ্জ্বল ইতিহাস',
      heritageBadge: '৮৯ বছরের সমৃদ্ধ ইতিহাস',
      historyTitle: 'প্রতিষ্ঠা ও ঐতিহাসিক প্রেক্ষাপট',
      historyText1: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয় ১৯৩৭ সালে স্থানীয় শিক্ষানুরাগী ব্যক্তিত্ব ও জনসাধারণের ঐকান্তিক প্রচেষ্টায় প্রতিষ্ঠিত হয়। ঢাকা-চট্টগ্রাম মহাসড়কের পাশে প্রায় ৪.৫০ একর সুরম্য ভূমিতে অবস্থিত এই প্রতিষ্ঠানটি বন্দর অঞ্চলের শিক্ষার প্রসারে অনন্য ভূমিকা পালন করে আসছে।',
      historyText2: 'ষষ্ঠ থেকে দশম শ্রেণি পর্যন্ত পরিচালিত এই প্রতিষ্ঠানে বিজ্ঞান, ব্যবসায় শিক্ষা ও মানবিক শাখার মাধ্যমে হাজার হাজার শিক্ষার্থী সফলতার সাথে শিক্ষা সম্পন্ন করে দেশ-বিদেশে প্রতিষ্ঠিত হয়েছেন।',
      foundersConflictNotice: 'ঐতিহাসিক তথ্যের নির্ভুলতা ও প্রকল্পের সত্যনিষ্ঠা নীতি অনুসারে প্রতিষ্ঠাতাগণের অবদান সংক্রান্ত উভয় নথিভুক্ত ঐতিহাসিক বিবরণ নিরপেক্ষভাবে তুলে ধরা হলো:',
      narrativeATitle: 'বিবরণ ১: আলহাজ্ব আব্দুর রহমান ভূঁইয়া',
      narrativeABody: 'একটি ঐতিহাসিক বিবরণ অনুসারে, বিশিষ্ট শিক্ষানুরাগী ও সমাজসেবক আলহাজ্ব আব্দুর রহমান ভূঁইয়া বিদ্যালয়টি প্রতিষ্ঠা ও জমি অনুদানে প্রধান ভূমিকা পালন করেন এবং তাঁর নামানুসারেই প্রতিষ্ঠানের নামকরণ "রহমানিয়া" করা হয়।',
      narrativeBTitle: 'বিবরণ ২: মোহাম্মদ ইস্রাফিল ও স্থানীয় হিতৈষীবৃন্দ',
      narrativeBBody: 'অপর একটি ঐতিহাসিক নথিসূত্রে মোহাম্মদ ইস্রাফিল এবং স্থানীয় বিশিষ্ট বিদ্যোৎসাহী ব্যক্তিবর্গের সমন্বিত উদ্যোগ ও ভূমিদানের কথা বিশেষভাবে উল্লেখযোগ্য হিসেবে সংরক্ষিত রয়েছে।',
      missionTitle: 'আমাদের লক্ষ্য (Mission)',
      missionBody: 'শিক্ষার্থীদের মাঝে আধুনিক বৈজ্ঞানিক জ্ঞান, দেশপ্রেম, নৈতিকতা ও সৃজনশীল মেধার উন্মেষ ঘটিয়ে আগামী দিনের সমৃদ্ধ বাংলাদেশ গড়ার দক্ষ নাগরিক তৈরি করা।',
      visionTitle: 'আমাদের দূরদৃষ্টি (Vision)',
      visionBody: 'একটি আন্তর্জাতিক মানসম্পন্ন ডিজিটাল স্মার্ট শিক্ষাঙ্গন হিসেবে রূপান্তর, যেখানে প্রতিটি শিক্ষার্থী সমতা, নিষ্ঠা ও উৎকর্ষের সাথে শিক্ষালাভের পূর্ণ সুযোগ পাবে।',
      coreValuesTitle: 'মূল আদর্শসমূহ',
      values: {
        integrity: 'সততা ও নৈতিক মূল্যবোধ',
        discipline: 'কঠোর প্রাতিষ্ঠানিক শৃঙ্খলা',
        excellence: 'শিক্ষায় গুণগত উৎকর্ষ',
        citizenship: 'দেশপ্রেম ও দায়িত্বশীল নাগরিকত্ব'
      }
    },
    academics: {
      sectionTitle: 'শিক্ষা কার্যক্রম ও পাঠ্যসূচি',
      sectionSubtitle: 'জাতীয় শিক্ষাক্রম ও পাঠ্যপুস্তক বোর্ড (এনসিটিবি) প্রণীত যুগোপযোগী পাঠদান ব্যবস্থা',
      scopeLabel: 'শ্রেণি বিন্যাস',
      scopeValue: 'ষষ্ঠ থেকে দশম শ্রেণি (মাধ্যমিক স্তর)',
      curriculumLabel: 'পাঠ্যক্রম',
      curriculumValue: 'জাতীয় শিক্ষাক্রম (NCTB) অনুমোদিত পাঠ্যক্রম',
      mediumLabel: 'মাধ্যম',
      mediumValue: 'বাংলা মাধ্যম',
      streamsTitle: 'উচ্চ মাধ্যমিক প্রস্তুতি শাখা (নবম ও দশম শ্রেণি)',
      scienceTitle: 'বিজ্ঞান বিভাগ (Science)',
      scienceDesc: 'পদার্থবিজ্ঞান, রসায়ন, জীববিজ্ঞান ও উচ্চতর গণিতের সমৃদ্ধ আধুনিক ল্যাব ও ব্যবহারিক ক্লাসভিত্তিক পাঠদান।',
      commerceTitle: 'ব্যবসায় শিক্ষা বিভাগ (Business Studies)',
      commerceDesc: 'হিসাববিজ্ঞান, ফিন্যান্স ও ব্যাংকিং এবং ব্যবসায় উদ্যোগ বিষয়ে তাত্ত্বিক ও বাস্তবমুখী জ্ঞানচর্চা।',
      humanitiesTitle: 'মানবিক বিভাগ (Humanities)',
      humanitiesDesc: 'বাংলাদেশের ইতিহাস, ভূগোল, পৌরনীতি, অর্থনীতি ও কৃষি শিক্ষা বিষয়ে বিশ্লেষণধর্মী ও সমৃদ্ধ সামাজিক পাঠ।',
      gradingTitle: 'মূল্যায়ন ও গ্রেডিং পদ্ধতি',
      gradingDesc: 'ঢাকা শিক্ষা বোর্ডের নির্দেশিকা অনুযায়ী ৭-স্তরের জিপিএ (৫.০০–০.০০) গ্রেডিং পদ্ধতি ও সৃজনশীল মূল্যায়ন কাঠামো সম্পূর্ণভাবে অনুসরণ করা হয়।'
    },
    admissions: {
      sectionTitle: 'ভর্তি তথ্য ও নীতিমালা',
      sectionSubtitle: 'বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টালের মাধ্যমে সরাসরি আবেদন, প্রয়োজনীয় তথ্য ও ভর্তি নির্দেশিকা',
      noticeHeader: 'শিক্ষাবর্ষের ভর্তি কার্যক্রম',
      eligibilityTitle: 'ভর্তির যোগ্যতা ও শর্তাবলী',
      classesAvailable: 'ষষ্ঠ, সপ্তম, অষ্টম ও নবম শ্রেণিতে আসন খালি থাকা সাপেক্ষে বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টালের মাধ্যমে সরাসরি আবেদন ও ভর্তি করা হয়।',
      processTitle: 'আবেদন ও নির্বাচন প্রক্রিয়া',
      step1Title: '১. সরাসরি অনলাইন আবেদন',
      step1Desc: 'বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টালের আবেদন ফরম পূরণ করে শিক্ষার্থীর ছবি ও প্রয়োজনীয় তথ্যসহ সরাসরি আবেদন জমা দিতে হয়।',
      step2Title: '২. আবেদন যাচাই ও তালিকা প্রকাশ',
      step2Desc: 'প্রাথমিক যাচাই ও মূল্যায়ন শেষে বিদ্যালয় নোটিশ বোর্ডে এবং ওয়েবসাইটে নির্বাচিত শিক্ষার্থীদের তালিকা প্রকাশ করা হয়।',
      step3Title: '৩. চূড়ান্ত ভর্তি ও সনদ যাচাই',
      step3Desc: 'নির্ধারিত তারিখের মধ্যে প্রয়োজনীয় মূল সনদ ও ফি জমা দিয়ে বিদ্যালয় কার্যালয় থেকে ভর্তি নিশ্চিত করতে হয়।',
      requiredDocsTitle: 'ভর্তির সময় প্রয়োজনীয় নথিপত্র',
      doc1: 'অনলাইন জন্ম নিবন্ধন সনদের ডিজিটাল সত্যায়িত কপি (বাধ্যতামূলক)',
      doc2: 'পূর্ববর্তী শ্রেণির চূড়ান্ত পরীক্ষার ট্রান্সক্রিপ্ট / মার্কশিট ও প্রশংসাপত্র',
      doc3: 'শিক্ষার্থীর সদ্যতোলা পাসপোর্ট সাইজের ৩ কপি রঙিন ছবি',
      doc4: 'পিতা ও মাতার জাতীয় পরিচয়পত্রের (NID) সত্যায়িত অনুলিপি',
      lotteryNote: 'বিশেষ দ্রষ্টব্য: ষষ্ঠ, সপ্তম, অষ্টম ও নবম শ্রেণির শিক্ষার্থীরা এখন কোনো বহিঃস্থ পোর্টাল ছাড়াই সরাসরি আমাদের বিদ্যালয়ের নিজস্ব অনলাইন ভর্তি পোর্টাল থেকে আবেদন করতে এবং MRHS-2026-XXXX ট্র্যাকিং নম্বর ব্যবহার করে আবেদনের অবস্থা যাচাই করতে পারবে।',
      applyGovtPortal: 'সরাসরি অনলাইনে আবেদন করুন'
    },
    facilities: {
      sectionTitle: 'ক্যাম্পাস ও আধুনিক সুযোগ-সুবিধা',
      sectionSubtitle: 'শিক্ষার্থীদের মানসিক ও শারীরিক বিকাশে প্রায় ৪.৫০ একরের সুরম্য ও সমৃদ্ধ ক্যাম্পাস',
      labTitle: 'বিজ্ঞান গবেষণাগার',
      labDesc: 'পদার্থ, রসায়ন ও জীববিজ্ঞানের প্রয়োজনীয় যন্ত্রপাতি ও পরীক্ষার সুবিধাসহ সুসজ্জিত পৃথক ল্যাব।',
      computerLabTitle: 'ডিজিটাল ও আইটি ল্যাব',
      computerLabDesc: 'শিক্ষার্থীদের তথ্যপ্রযুক্তি দক্ষতা বৃদ্ধি এবং কম্পিউটার প্রোগ্রামিং শেখার আধুনিক ডিজিটাল ও আইটি ল্যাব সুবিধা।',
      libraryTitle: 'কেন্দ্রীয় পাঠাগার',
      libraryDesc: 'পাঠ্যবই, রেফারেন্স গ্রন্থ, বিশ্বকোষ, সাহিত্য ও মননশীল বইয়ের সমৃদ্ধ সমাহার।',
      fieldTitle: 'বিশাল খেলার মাঠ',
      fieldDesc: 'বার্ষিক ক্রীড়া প্রতিযোগিতা, ফুটবল, ক্রিকেট এবং শিক্ষার্থীদের নিয়মিত শরীরচর্চার উন্মুক্ত সবুজ প্রাঙ্গণ।',
      minarTitle: 'শহীদ মিনার',
      minarDesc: 'মহান ভাষা আন্দোলনের অমর শহীদদের স্মরণে ক্যাম্পাসে নির্মিত শ্রদ্ধার স্মারক।',
      multimediaTitle: 'মাল্টিমিডিয়া ক্লাসরুম',
      multimediaDesc: 'প্রজেক্টর ও ডিজিটাল কনটেন্টের মাধ্যমে শিক্ষার্থীদের জন্য আনন্দময় ও ভিজ্যুয়াল শিখন ব্যবস্থা।',
      coCurricularSectionTitle: 'বিদ্যালয়ের বিশেষ ফিচার ও সহপাঠক্রমিক কার্যক্রম',
      coCurricularSectionSubtitle: 'পাঠ্যবইয়ের পাশাপাশি ভাষা দক্ষতা, মেধা বিকাশ, অলিম্পিয়াড ও নেতৃত্ব গঠনে নিয়মিত কার্যক্রম',
      debatingTitle: 'ইংলিশ ডিবেটিং ক্লাস ও ক্লাব (English Debating Class)',
      debatingDesc: 'শিক্ষার্থীদের ইংরেজি ভাষায় দক্ষতা, উচ্চারণ, উপস্থিত বক্তৃতা ও বিতর্ক চর্চার জন্য নিয়মিত ইংলিশ ডিবেটিং ক্লাস ও ভাষা অনুশীলন সেশন।',
      coCurricularTitle: 'কো-কারিকুলার অ্যাক্টিভিটিস (সহপাঠক্রমিক কার্যক্রম)',
      coCurricularDesc: 'সাংস্কৃতিক অনুষ্ঠান, রচনা ও আবৃত্তি প্রতিযোগিতা, দেয়াল পত্রিকা, বিজ্ঞান মেলা ও সৃজনশীল ক্লাব কার্যক্রম।',
      englishOlympiadTitle: 'ইংলিশ অলিম্পিয়াড (English Olympiad)',
      englishOlympiadDesc: 'আঞ্চলিক ও জাতীয় পর্যায়ের ইংলিশ অলিম্পিয়াডে অংশগ্রহণের লক্ষ্যে শিক্ষার্থীদের গ্রামার, ভোকাবুলারি ও কম্প্রিহেনশন ভিত্তিক বিশেষ প্রস্তুতি।',
      mathOlympiadTitle: 'ম্যাথ অলিম্পিয়াড (Math Olympiad)',
      mathOlympiadDesc: 'গাণিতিক যুক্তি, সমস্যা সমাধান ও বিশ্লেষণাত্মক দক্ষতা বৃদ্ধির জন্য নিয়মিত ম্যাথ অলিম্পিয়াড অনুশীলন ও প্রতিযোগিতামূলক প্রশিক্ষণ।',
      scoutsTitle: 'বাংলাদেশ স্কাউটস (Scouts)',
      scoutsDesc: 'শিক্ষার্থীদের শৃঙ্খলা, আত্মনির্ভরশীলতা, প্রাথমিক চিকিৎসা, ক্যাম্পিং ও সমাজসেবামূলক নেতৃত্ব গঠনে সক্রিয় স্কুল স্কাউট ইউনিট।'
    },
    administration: {
      sectionTitle: 'প্রশাসন ও পরিচালনা পর্ষদ',
      sectionSubtitle: 'বিদ্যালয়ের প্রাতিষ্ঠানিক শৃঙ্খলা, স্বচ্ছতা ও শিক্ষা ব্যবস্থাপনার নেতৃত্ব',
      governanceTitle: 'প্রাতিষ্ঠানিক পরিচালনা কাঠামো',
      governanceDesc: 'বিদ্যালয়টি মাধ্যমিক ও উচ্চ মাধ্যমিক শিক্ষা বোর্ড, ঢাকার নীতিমালার আওতায় একটি সম্মানিত ম্যানেজিং কমিটি ও প্রধান শিক্ষকের নেতৃত্বে পরিচালিত হয়।',
      verificationNotice: 'প্রকল্পের প্রাতিষ্ঠানিক সত্যনিষ্ঠা ও নো-ফেব্রিকেশন নীতি অনুযায়ী শিক্ষক ও কমিটির সদস্যদের নাম বিদ্যালয় কর্তৃপক্ষের অফিসিয়াল স্বাক্ষরিত অনুমোদন সাপেক্ষে প্রকাশ করা হবে। কোনো কাল্পনিক নাম বা ছবি ব্যবহার করা হয় না।',
      headTeacherRole: 'প্রধান শিক্ষকের কার্যালয়',
      committeeRole: 'বিদ্যালয় পরিচালনা কমিটি (Managing Committee)',
      statusUpdating: 'অফিসিয়াল তথ্য যাচাই ও হালনাগাদকরণ প্রক্রিয়াধীন',
      statutoryNote: 'পরিচালনা পর্ষদের সম্মানিত সভাপতি, প্রধান শিক্ষক (সম্পাদক), শিক্ষক প্রতিনিধি ও অভিভাবক প্রতিনিধিগণের পূর্ণাঙ্গ বিবরণী স্কুল প্রশাসনিক রেকর্ডের সাথে সংগতি রেখে প্রকাশ করা হবে।'
    },
    gallery: {
      sectionTitle: 'চিত্রশালা ও আলোকচিত্র',
      sectionSubtitle: 'বিদ্যালয় জীবনের স্মরণীয় মুহূর্ত, জাতীয় দিবস উদযাপন ও একাডেমিক সাফল্য',
      photoTab: 'আলোকচিত্র (Photos)',
      videoTab: 'ভিডিও ও তথ্যচিত্র',
      officialCrestTitle: 'বিদ্যালয়ের অফিশিয়াল মনোগ্রাম / ক্রেস্ট',
      officialCrestDesc: '১৯৩৭ সালে প্রতিষ্ঠিত মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের ঐতিহ্যের প্রতীক সবুজ বলয় ও আলোকবর্তিকা খচিত মনোগ্রাম।',
      campusLifeTitle: 'ক্যাম্পাস ও পরিবেশ',
      sportsTitle: 'বার্ষিক ক্রীড়া ও সংস্কৃতি',
      eventsTitle: 'জাতীয় দিবস ও অনুষ্ঠানমালা',
      emptyMedia: 'বর্তমানে গ্যালারিতে অতিরিক্ত কোনো মিডিয়া যুক্ত নেই।'
    },
    downloads: {
      sectionTitle: 'ডাউনলোড কর্নার',
      sectionSubtitle: 'একাডেমিক সিলেবাস, পরীক্ষার রুটিন ও প্রাতিষ্ঠানিক ফরম সংগ্রহ করুন',
      syllabusTab: 'সিলেবাস',
      routineTab: 'পরীক্ষার রুটিন',
      formsTab: 'ভর্তি ও আবেদন ফরম',
      calendarTab: 'একাডেমিক ক্যালেন্ডার',
      fileNameCol: 'নথির শিরোনাম',
      categoryCol: 'বিভাগ',
      fileSizeCol: 'ফাইলের আকার',
      actionCol: 'কার্যক্রম',
      downloadBtn: 'ডাউনলোড',
      emptyDownloads: 'কোনো নথি পাওয়া যায়নি।'
    },
    contact: {
      sectionTitle: 'যোগাযোগ ও অবস্থান',
      sectionSubtitle: 'যেকোনো প্রাতিষ্ঠানিক অনুসন্ধান ও তথ্যের জন্য সরাসরি আমাদের সাথে যোগাযোগ করুন',
      addressHeader: 'বিদ্যালয়ের ঠিকানা',
      phoneHeader: 'অফিস মোবাইল ও হেল্পলাইন',
      emailHeader: 'অফিসিয়াল ইমেইল',
      phoneValue: '01855-908201',
      emailValue: 'mrhs1123800@gmail.com',
      facebookUrl: 'https://www.facebook.com/profile.php?id=100071302135033',
      hoursHeader: 'অফিস সময়সূচি',
      hoursValue: 'রবিবার থেকে বৃহস্পতিবার: সকাল ৯:০০ টা - বিকাল ৪:০০ টা (শুক্রবার ও শনিবার বন্ধ)',
      formTitle: 'অনলাইনে বার্তা বা অনুসন্ধান পাঠান',
      nameLabel: 'আপনার পূর্ণ নাম',
      emailLabel: 'ইমেইল ঠিকানা',
      phoneLabel: 'মোবাইল নম্বর',
      subjectLabel: 'বিষয়',
      messageLabel: 'আপনার বক্তব্য বা অনুসন্ধান',
      submitBtn: 'বার্তা প্রেরণ করুন',
      submitting: 'প্রেরণ করা হচ্ছে...',
      successMsg: 'আপনার বার্তাটি সফলভাবে প্রেরণ করা হয়েছে। বিদ্যালয় কার্যালয় থেকে দ্রুত যোগাযোগ করা হবে।',
      errorMsg: 'বার্তা প্রেরণে সমস্যা হয়েছে। দয়া করে পুনরায় চেষ্টা করুন অথবা সরাসরি ফোনে যোগাযোগ করুন।',
      locationNote: 'মদনপুর বাসস্ট্যান্ড থেকে ঢাকা-চট্টগ্রাম মহাসড়ক সংলগ্ন শান্ত ও প্রাকৃতিক পরিবেশে বিদ্যালয়ের প্রধান প্রবেশদ্বার অবস্থিত।',
      googleMapsBtn: 'গুগল ম্যাপে অবস্থান দেখুন'
    },
    accessibility: {
      contrastLabel: 'কনট্রাস্ট পরিবর্তন',
      contrastNormal: 'স্বাভাবিক',
      contrastHigh: 'উচ্চ কনট্রাস্ট',
      textSizeLabel: 'অক্ষরের আকার',
      textNormal: 'স্বাভাবিক (১০০%)',
      textLarge: 'বড় (১১৫%)',
      textXLarge: 'অতি বড় (১৩০%)',
      langSwitch: 'English'
    },
    admin: {
      loginTitle: 'প্রশাসনিক লগইন',
      loginSubtitle: 'মদনপুর রহমানিয়া উচ্চ বিদ্যালয়ের সুরক্ষিত অ্যাডমিন ম্যানেজমেন্ট কনসোল',
      emailLabel: 'অফিসিয়াল ইমেইল',
      passwordLabel: 'পাসওয়ার্ড',
      signInBtn: 'লগইন করুন',
      signOutBtn: 'লগআউট',
      dashboardTitle: 'অ্যাডমিন ড্যাশবোর্ড',
      overviewTab: 'সারসংক্ষেপ',
      noticesTab: 'বিজ্ঞপ্তি ব্যবস্থাপনা',
      messagesTab: 'প্রাপ্ত বার্তা সমূহ',
      totalNotices: 'মোট বিজ্ঞপ্তি',
      totalDownloads: 'মোট ডাউনলোড ফাইল',
      totalInquiries: 'প্রাপ্ত অনুসন্ধান',
      newNoticeBtn: 'নতুন বিজ্ঞপ্তি যোগ করুন',
      saveBtn: 'সংরক্ষণ করুন',
      cancelBtn: 'বাতিল',
      deleteBtn: 'মুছে ফেলুন',
      noPermission: 'আপনার প্রশাসনিক অনুমতি নেই।'
    }
  },
  en: {
    institution: {
      name: 'Madanpur Rahmania High School',
      subname: 'Historic Academic Institution, Bandar, Narayanganj',
      eiinLabel: 'EIIN',
      eiinValue: '112380',
      boardCodeLabel: 'Exam Center Code',
      boardCodeValue: '848 (Bandar)',
      estYearLabel: 'Established',
      estYearValue: '1937 AD',
      boardLabel: 'Education Board',
      boardValue: 'Board of Intermediate and Secondary Education, Dhaka',
      location: 'Madanpur, Bandar, Narayanganj',
      fullAddress: 'Adjacent to Madanpur Bus Stand, Dhaka-Chittagong Highway, Bandar, Narayanganj - 1411',
      campusAreaLabel: 'Campus Area',
      campusAreaValue: '~4.50 Acres',
      shiftLabel: 'Shift',
      shiftValue: 'Morning & Day (Unified Institutional Governance)',
      genderLabel: 'Education Type',
      genderValue: 'Co-educational'
    },
    nav: {
      home: 'Home',
      about: 'About & History',
      history: 'Heritage & Archives',
      academics: 'Academics',
      admissions: 'Admissions',
      facilities: 'Facilities',
      teachers: 'Teachers',
      administration: 'Administration',
      notices: 'Noticeboard',
      gallery: 'Gallery',
      downloads: 'Downloads',
      contact: 'Contact',
      adminPortal: 'Admin Portal',
      skipToContent: 'Skip to main content'
    },
    hero: {
      tagline: 'Beacon of Knowledge, Discipline & Humanity · Established 1937',
      headline: 'Madanpur Rahmania High School',
      subheadline: 'A historic secondary educational institution with an 89-year legacy, dedicated to academic excellence, moral integrity, and enlightened citizenship.',
      exploreBtn: 'Discover School',
      noticesBtn: 'View Circulars',
      verifiedBadge: 'Government & Board Approved Secondary School'
    },
    notices: {
      sectionTitle: 'Noticeboard & Official Circulars',
      sectionSubtitle: 'Stay updated with examination schedules, academic notices, and official announcements',
      viewAll: 'All Circulars',
      allFilter: 'All',
      academicFilter: 'Academic',
      examFilter: 'Examinations',
      admissionFilter: 'Admissions',
      adminFilter: 'Administrative',
      emergencyFilter: 'Emergency',
      publishedOn: 'Published Date',
      downloadPdf: 'Download PDF',
      emptyNotice: 'No circulars available at this moment. Please check back regularly.',
      emptyFilteredNotice: 'No notices found under this selected category.',
      latestCirculars: 'Latest Announcements'
    },
    about: {
      sectionTitle: 'Heritage & Foundation History',
      sectionSubtitle: 'Serving generations of students in Bandar Upazila, Narayanganj since 1937',
      heritageBadge: '89 Years of Academic Legacy',
      historyTitle: 'Historical Inception and Development',
      historyText1: 'Madanpur Rahmania High School was founded in 1937 through the dedicated patronage of local philanthropists and education enthusiasts. Spanning a generous ~4.5-acre campus along the Dhaka-Chittagong Highway, the school has stood as a beacon of learning in Narayanganj.',
      historyText2: 'Serving students from Class 6 through Class 10 with specialized Science, Business Studies, and Humanities streams, the institution has nurtured thousands of alumni who contribute meaningfully across Bangladesh and the world.',
      foundersConflictNotice: 'In accordance with historical accuracy and academic research ethics, both documented historical accounts regarding the school founders are presented objectively:',
      narrativeATitle: 'Historical Record A: Alhaj Abdur Rahman Bhuiyan',
      narrativeABody: 'According to one historical account, noted philanthropist Alhaj Abdur Rahman Bhuiyan played the pivotal role in donating land and establishing the institution, after whom the school was named "Rahmania".',
      narrativeBTitle: 'Historical Record B: Mohammad Israfil & Local Benefactors',
      narrativeBBody: 'According to another respected archival record, Mohammad Israfil alongside distinguished local community patrons spearheaded the founding initiative and collective land patronage.',
      missionTitle: 'Our Mission',
      missionBody: 'To cultivate scientific knowledge, moral values, and creative potential in every student, preparing disciplined leaders for the future of Bangladesh.',
      visionTitle: 'Our Vision',
      visionBody: 'To evolve as an exemplary, digitally empowered institution ensuring equal opportunity, intellectual rigor, and holistic character formation.',
      coreValuesTitle: 'Core Institutional Values',
      values: {
        integrity: 'Integrity & Ethics',
        discipline: 'Strict Discipline',
        excellence: 'Academic Excellence',
        citizenship: 'Patriotic Citizenship'
      }
    },
    academics: {
      sectionTitle: 'Academic Programs & Curriculum',
      sectionSubtitle: 'Comprehensive secondary education adhering to National Curriculum and Textbook Board (NCTB) standards',
      scopeLabel: 'Academic Span',
      scopeValue: 'Classes 6 to 10 (Secondary Level)',
      curriculumLabel: 'Curriculum',
      curriculumValue: 'National Curriculum (NCTB) Approved',
      mediumLabel: 'Instruction Medium',
      mediumValue: 'Bangla Medium',
      streamsTitle: 'Secondary Streams (Classes 9 & 10)',
      scienceTitle: 'Science Stream',
      scienceDesc: 'Rigorous coursework in Physics, Chemistry, Biology, and Higher Mathematics supported by laboratory practicals.',
      commerceTitle: 'Business Studies Stream',
      commerceDesc: 'Applied understanding of Accounting, Finance & Banking, and Business Entrepreneurship.',
      humanitiesTitle: 'Humanities Stream',
      humanitiesDesc: 'In-depth study of History, Geography, Civics, Economics, and Agriculture Studies cultivating critical societal awareness.',
      gradingTitle: 'Evaluation & Grading System',
      gradingDesc: 'Adheres strictly to the Dhaka Education Board standardized 7-tier GPA (5.00–0.00) grading scale and continuous creative assessments.'
    },
    admissions: {
      sectionTitle: 'Admissions & Guidelines',
      sectionSubtitle: 'Direct online application through the school portal, admission requirements, and guidelines for new applicants',
      noticeHeader: 'Academic Year Admissions',
      eligibilityTitle: 'Eligibility & Requirements',
      classesAvailable: 'Direct online applications are open for Classes 6, 7, 8, and 9 through our school admission portal subject to seat availability.',
      processTitle: 'Application & Selection Flow',
      step1Title: '1. Direct Online Application',
      step1Desc: 'Submit the online admission form directly on the school website with student details and passport photo to receive a tracking ID.',
      step2Title: '2. Application Review & Merit List',
      step2Desc: 'Following verification and assessment, selected candidate lists are published on the school noticeboard and web portal.',
      step3Title: '3. Document Verification & Enrollment',
      step3Desc: 'Selected candidates finalize enrollment by presenting original certificates and fee submission at the school office.',
      requiredDocsTitle: 'Required Documentation',
      doc1: 'Attested copy of Digital Online Birth Registration Certificate (Mandatory)',
      doc2: 'Academic transcript/marksheet & testimonial from previous school',
      doc3: '3 recent passport-size colored photographs of the student',
      doc4: 'Attested copies of National ID (NID) cards of father and mother',
      lotteryNote: 'Important Notice: Applicants for Classes 6, 7, 8, and 9 apply directly through our school’s own Online Admission Portal and can track application status anytime using their MRHS-2026-XXXX tracking ID.',
      applyGovtPortal: 'Apply Online Now'
    },
    facilities: {
      sectionTitle: 'Campus & Facilities',
      sectionSubtitle: 'A 4.5-acre expansive campus designed for rigorous intellectual growth and healthy physical recreation',
      labTitle: 'Science Laboratories',
      labDesc: 'Dedicated, well-equipped experimental spaces for Physics, Chemistry, and Biological Sciences.',
      computerLabTitle: 'Digital & IT Lab',
      computerLabDesc: 'Modern computing and Digital IT Lab infrastructure enabling computer literacy, coding basics, and multimedia education.',
      libraryTitle: 'Central Library',
      libraryDesc: 'Curated collection of academic textbooks, reference works, literature, encyclopedias, and historical documents.',
      fieldTitle: 'Expansive Sports Ground',
      fieldDesc: 'Large green sports field hosting annual athletics, inter-school tournaments, and daily sports activities.',
      minarTitle: 'Shahid Minar',
      minarDesc: 'Campus memorial honoring the martyrs of the 1952 Language Movement.',
      multimediaTitle: 'Multimedia Classrooms',
      multimediaDesc: 'Classrooms equipped with modern digital projection to deliver interactive, visual learning modules.',
      coCurricularSectionTitle: 'School Features & Co-curricular Activities',
      coCurricularSectionSubtitle: 'Enriching classroom academics with structured language practice, Olympiads, creativity, and scouting leadership',
      debatingTitle: 'English Debating Class',
      debatingDesc: 'Dedicated English debating classes and spoken practice workshops building students’ fluency, pronunciation, and critical articulation.',
      coCurricularTitle: 'Co-curricular Activities',
      coCurricularDesc: 'Cultural celebrations, recitation, essay competitions, science fairs, wall magazines, and creative clubs for holistic student growth.',
      englishOlympiadTitle: 'English Olympiad',
      englishOlympiadDesc: 'Structured mentorship in grammar, vocabulary, comprehension, and academic writing for regional and national English Olympiads.',
      mathOlympiadTitle: 'Math Olympiad',
      mathOlympiadDesc: 'Regular mathematical reasoning, logic, and problem-solving workshops preparing students for regional and national Math Olympiads.',
      scoutsTitle: 'Bangladesh Scouts',
      scoutsDesc: 'Active school Scout unit fostering discipline, first aid readiness, outdoor leadership, and community service values.'
    },
    administration: {
      sectionTitle: 'Administration & Governance',
      sectionSubtitle: 'Institutional oversight, leadership structure, and statutory governance',
      governanceTitle: 'Governance Structure',
      governanceDesc: 'The institution operates under the guidelines of the Board of Intermediate and Secondary Education, Dhaka, guided by a Managing Committee and the Office of the Head Teacher.',
      verificationNotice: 'In accordance with strict institutional truth and zero-fabrication standards, names of committee members and faculty are published upon formal certified school authorization. No synthetic personas are used.',
      headTeacherRole: 'Office of the Head Teacher',
      committeeRole: 'Managing Committee (পর্ষদ)',
      statusUpdating: 'Official Records Verification in Progress',
      statutoryNote: 'Official profiles for the Committee President, Head Teacher (Member Secretary), Teacher Representatives, and Guardian Representatives will be synchronized with certified school gazettes.'
    },
    gallery: {
      sectionTitle: 'Photo & Media Gallery',
      sectionSubtitle: 'Visual documentation of campus heritage, national celebrations, and student milestones',
      photoTab: 'Photographs',
      videoTab: 'Videos & Documentaries',
      officialCrestTitle: 'Official School Monogram & Crest',
      officialCrestDesc: 'Verified institutional emblem featuring green concentric rings and the central torch of enlightenment, established 1937.',
      campusLifeTitle: 'Campus & Environment',
      sportsTitle: 'Athletics & Cultural Events',
      eventsTitle: 'National Observances',
      emptyMedia: 'No additional media assets currently cataloged.'
    },
    downloads: {
      sectionTitle: 'Public Downloads Center',
      sectionSubtitle: 'Access academic syllabi, examination schedules, circulars, and institutional forms',
      syllabusTab: 'Syllabus',
      routineTab: 'Exam Routines',
      formsTab: 'Application Forms',
      calendarTab: 'Academic Calendar',
      fileNameCol: 'Document Title',
      categoryCol: 'Category',
      fileSizeCol: 'File Size',
      actionCol: 'Action',
      downloadBtn: 'Download',
      emptyDownloads: 'No documents currently listed.'
    },
    contact: {
      sectionTitle: 'Contact & Location',
      sectionSubtitle: 'Reach out to the school administrative office for inquiries, admissions, and verification',
      addressHeader: 'Postal Address',
      phoneHeader: 'Office Mobile & Helpline',
      emailHeader: 'Official Email',
      phoneValue: '01855-908201',
      emailValue: 'mrhs1123800@gmail.com',
      facebookUrl: 'https://www.facebook.com/profile.php?id=100071302135033',
      hoursHeader: 'Office Hours',
      hoursValue: 'Sunday to Thursday: 9:00 AM - 4:00 PM (Closed Friday & Saturday)',
      formTitle: 'Send an Official Inquiry',
      nameLabel: 'Your Full Name',
      emailLabel: 'Email Address',
      phoneLabel: 'Phone Number',
      subjectLabel: 'Subject',
      messageLabel: 'Your Inquiry / Message',
      submitBtn: 'Submit Inquiry',
      submitting: 'Submitting...',
      successMsg: 'Your inquiry has been successfully submitted to the school administration.',
      errorMsg: 'Failed to send message. Please try again or contact the school office directly via phone.',
      locationNote: 'Located conveniently adjacent to Madanpur Bus Stand on the Dhaka-Chittagong Highway, Bandar Upazila, Narayanganj.',
      googleMapsBtn: 'View on Google Maps'
    },
    accessibility: {
      contrastLabel: 'Contrast Mode',
      contrastNormal: 'Normal',
      contrastHigh: 'High Contrast',
      textSizeLabel: 'Text Sizing',
      textNormal: 'Normal (100%)',
      textLarge: 'Large (115%)',
      textXLarge: 'Extra Large (130%)',
      langSwitch: 'বাংলা'
    },
    admin: {
      loginTitle: 'Administrative Login',
      loginSubtitle: 'Secure management portal for Madanpur Rahmania High School',
      emailLabel: 'Official Email',
      passwordLabel: 'Password',
      signInBtn: 'Sign In',
      signOutBtn: 'Sign Out',
      dashboardTitle: 'Admin Dashboard',
      overviewTab: 'Overview',
      noticesTab: 'Manage Notices',
      messagesTab: 'Inquiries',
      totalNotices: 'Total Notices',
      totalDownloads: 'Total Downloads',
      totalInquiries: 'Received Inquiries',
      newNoticeBtn: 'Post New Notice',
      saveBtn: 'Save',
      cancelBtn: 'Cancel',
      deleteBtn: 'Delete',
      noPermission: 'You do not have administrative privileges.'
    }
  }
};
