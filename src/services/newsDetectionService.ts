import type { Industry } from '../types';

export interface DetectionResult {
  industry: Industry | 'MOVIE NEWS';
  confidence: number;
  reason: string;
}

const BOLLYWOOD_ACTORS = [
  'shah rukh khan', 'salman khan', 'aamir khan', 'akshay kumar',
  'ranbir kapoor', 'hrithik roshan', 'ranveer singh', 'varun dhawan',
  'tiger shroff', 'kartik aaryan', 'ayushmann khurrana', 'rajkummar rao',
  'vicky kaushal', 'sidharth malhotra', 'arjun kapoor', 'shahid kapoor',
  'saif ali khan', 'abhishek bachchan', 'amitabh bachchan', 'diljit dosanjh',
  'deepika padukone', 'alia bhatt', 'priyanka chopra', 'kareena kapoor',
  'katrina kaif', 'anushka sharma', 'kriti sanon', 'shraddha kapoor',
  'kiara advani', 'janhvi kapoor', 'sara ali khan', 'disha patani',
  'jacqueline fernandez', 'nawazuddin siddiqui', 'kay kay menon',
  'pankaj tripathi', 'madhuri dixit', 'kajol', 'ajay devgn',
  'anil kapoor', 'boman irani', 'anupam kher', 'naseeruddin shah',
  'sunny deol', 'bobby deol', 'john abraham', 'emraan hashmi',
  'sanjay dutt', 'jackie shroff', 'danny denzongpa',
  'sanjay leela bhansali', 'karan johar', 'rohit shetty', 'anubhav sinha',
  'kabir khan', 'zoya akhtar', 'aditya chopra', 'madhur bhandarkar',
  'yash chopra', 'vishal bhardwaj', 'imtiaz ali', 'anurag kashyap',
  's.s. rajamouli',
];

const TAMIL_ACTORS = [
  'thalapathy vijay', 'vijay', 'ajith kumar', 'rajinikanth',
  'suriya', 'dhanush', 'sivakarthikeyan', 'karthi',
  'vishal', 'simbu', 'silambarasan',
  'jayam ravi', 'arya', 'vijay sethupathi', 'nayanthara',
  'trisha', 'keerthy suresh', 'aishwarya rajesh', 'amala paul',
  'tamannaah', 'kajal agarwal', 'shruti haasan',
  'mani ratnam', 'shankar', 'vetrimaaran', 'lokesh kanagaraj',
  'karthik subbaraj', 'pa ranjith', 'siddharth',
  'a. r. rahman', 'ilaiyaraaja', 'yuvan shankar raja',
  'hari', 'a. l. vijay', 's. j. surah',
];

const TELUGU_ACTORS = [
  'prabhas', 'mahesh babu', 'allu arjun', 'jr ntr',
  'ram charan', 'naga chaitanya', 'vijay deverakonda', 'nani',
  'venkatesh', 'chiranjeevi', 'balakrishna', 'sai pallavi',
  'rassi khanna', 'pooja hegde', 'rakul preet singh',
  'kajal agarwal', 'tamannaah bhatia', 'anushka shetty',
  'trivikram', 's.s. rajamouli', 'pur jagannadh', 'sukumar',
  'koratala siva', 'boyapati srinu',
];

const MALAYALAM_ACTORS = [
  'mohanlal', 'mammootty', 'dulquer salmaan', 'prithviraj',
  'fahadh faasil', 'tovino thomas', 'nivin pauly', 'biju menon',
  'kunchacko boban', 'jayasurya', 'asif ali', 'soubin shahir',
  'shine tom chacko', 'nazriya nazim', 'manju warrier',
  'parvathy', 'asha sarath', 'wamiqa gabbi',
  'lijo jose pellissery', 'jeethu joseph', 'jude anthony joseph',
  'basil joseph', 'mahesh narayanan',
];

const KANNADA_ACTORS = [
  'yash', 'sudeep', 'darshan', 'puneeth rajkumar',
  'shivarajkumar', 'raghavendra rajkumar', 'vijay raghavendra',
  'ganesh', 'ajay rao', 'radhika pandit',
  'rashmika mandanna', 'shraddha srinath',
  'prashant neel', 'shekhar suri',
  'daali dhananjaya', 'v. harikrishna',
];

const BENGALI_ACTORS = [
  'prosenjit', 'shakib khan', 'dev', 'jeet',
  'srijit mukherji', 'kaushik ganguly', 'abir chatterjee',
  'parambrata chatterjee', 'ritwik chakraborty',
  'koel mallick', 'nusrat jahan', 'diti saha',
  'bidya sinha saha mim', 'anirban bhattacharya',
  'churni ganguly', 'paoli dam', 'swastika mukherjee',
  'rahat hossain', 'puja chery',
];

const HOLLYWOOD_ACTORS = [
  'tom cruise', 'leonardo dicaprio', 'brad pitt', 'jennifer lawrence',
  'scarlett johansson', 'robert downey jr', 'chris evans', 'chris hemsworth',
  'margot robbie', 'angelina jolie', 'johnny depp', 'will smith',
  'dwayne johnson', 'keanu reeves', 'tom hanks', 'morgan freeman',
  'cillian murphy', 'florence pugh', 'timothee chalamet', 'zendaya',
  'austin butler', 'paul mescal', 'pedro pascal', 'ana de armas',
  'meryl streep', 'denzel washington', 'al pacino', 'robert de niro',
  'jennifer aniston', 'julia roberts', 'nicole kidman',
  'tom hardy', 'jason statham', 'vin diesel', 'kevin hart',
  'jack black', 'jim carrey', 'adam sandler', 'ryan reynolds',
  'hugh jackman', 'jake gyllenhaal', 'jake gyllenhall',
  'harrison ford', 'samuel l. jackson', 'matthew mcconaughey',
  'anne hathaway', 'emma stone', 'emma watson',
  'charlize theron', 'natalie portman', 'gal gadot',
  'brie larson', 'letitia wright', 'lupita nyong\'o',
  'mahershala ali', 'rami malek', 'joaquin phoenix',
  'willem dafoe', 'christian bale', 'michael kane',
  'gary oldman', 'edward norton', 'mark ruffalo',
  'jeremy renner', 'paul rudd', 'benedict cumberbatch',
  'tom hiddleston', 'chris pratt', 'dave bautista',
  'sebastian stan', 'anthony mackie', 'don cheadle',
  'chadwick boseman', 'letitia wright',
];

const HOLLYWOOD_STUDIOS = [
  'warner bros', 'warner brothers', 'disney', 'universal pictures',
  'paramount pictures', 'sony pictures', 'mgm', '20th century studios',
  '20th century fox', 'lionsgate', 'a24', 'marvel studios', 'dc studios',
  'pixar', 'dreamworks', 'illumination', 'blumhouse', 'legendary',
  'amblin entertainment', 'columbia pictures', 'fox searchlight',
  'focus features', 'new line cinema', 'walt disney', 'netflix film',
  'apple original films', 'amazon mgm',
];

const OTT_PLATFORMS = [
  'netflix', 'prime video', 'amazon prime video', 'disney+', 'hotstar',
  'disney plus', 'disney plus hotstar', 'zee5', 'sonyliv', 'sony liv',
  'jiocinema', 'voot', 'mx player', 'aha', 'sun nxt', 'hoichoi',
  'apple tv+', 'hbo max', 'hulu', 'peacock', 'paramount+',
  'crunchyroll', 'discovery+',
];

const HOLLYWOOD_SOURCES = ['variety', 'deadline', 'hollywood reporter', 'the wrap', 'indiewire', 'collider', 'screenrant', 'slashfilm', 'empire', 'total film', 'the cinemaholic', 'comingsoon', 'movieweb', 'ign movies'];

const BOLLYWOOD_SOURCES = ['bollywood hungama', 'hindustan times bollywood', 'times of india bollywood', 'indian express cinema', 'filmfare', 'koimoi', 'pinkvilla', 'spotboye', 'bollywood bubble', 'bollywood life'];

const INDUSTRY_KEYWORD_ENTRIES: { industry: string; patterns: RegExp[] }[] = [
  {
    industry: 'Hollywood',
    patterns: [
      /\bhollywood\b/i, /\bamerican\s+(film|cinema|movie)\b/i,
    ],
  },
  {
    industry: 'Bollywood',
    patterns: [
      /\bbollywood\b/i, /\bhindi\s+(film|cinema|movie|industry)\b/i,
      /\bindian\s+box\s+office\b/i, /\bmumbai\s+(film|cinema)\b/i,
      /\bindian\s+film\s+industry\b/i, /\bfilmfare\b/i, /\biiifa\b/i,
    ],
  },
  {
    industry: 'Tamil',
    patterns: [
      /\btamil\s+(cinema|film|movie|industry)\b/i, /\bkollywood\b/i,
    ],
  },
  {
    industry: 'Telugu',
    patterns: [
      /\btelugu\s+(cinema|film|movie|industry)\b/i, /\btollywood\b/i,
    ],
  },
  {
    industry: 'Malayalam',
    patterns: [
      /\bmalayalam\s+(cinema|film|movie|industry)\b/i, /\bmollywood\b/i,
    ],
  },
  {
    industry: 'Kannada',
    patterns: [
      /\bkannada\s+(cinema|film|movie|industry)\b/i, /\bsandalwood\b/i,
    ],
  },
  {
    industry: 'Bengali',
    patterns: [
      /\bb[aoe]ng[aoe]li?\s+(cinema|film|movie|industry)\b/i,
      /\bbangla\s+(cinema|film|movie|industry)\b/i,
      /\btollygunge\b/i,
    ],
  },
  {
    industry: 'OTT',
    patterns: [
      /\bott\b/i, /\bweb\s+series\b/i, /\bstreaming\s+(service|platform)\b/i,
      /\bdigital\s+(release|premiere)\b/i, /\bdirect\s+to\s+digital\b/i,
      ...OTT_PLATFORMS.map(p => new RegExp(`\\b${p}\\b`, 'i')),
    ],
  },
  {
    industry: 'TV Series',
    patterns: [
      /\btv\s+series\b/i, /\btelevision\s+series\b/i, /\btv\s+show\b/i,
      /\bnetwork\s+series\b/i, /\bcable\s+series\b/i, /\brenewed\s+for\b/i,
      /\bseason\s+(premiere|finale|renewed)\b/i,
    ],
  },
];

export function detectNewsIndustry(
  title: string,
  description: string = '',
  source?: string
): DetectionResult {
  const text = `${title} ${description}`.toLowerCase();

  const scores: Record<string, number> = {};
  const reasons: string[] = [];

  // 1. Direct industry keywords (highest confidence)
  for (const entry of INDUSTRY_KEYWORD_ENTRIES) {
    for (const pattern of entry.patterns) {
      if (pattern.test(text)) {
        scores[entry.industry] = (scores[entry.industry] || 0) + 10;
        reasons.push(`Keyword matches ${entry.industry}`);
        break;
      }
    }
  }

  // 2. Actor name matches
  const actorChecks: [string, string[], number][] = [
    ['Bollywood', BOLLYWOOD_ACTORS, 6],
    ['Tamil', TAMIL_ACTORS, 6],
    ['Telugu', TELUGU_ACTORS, 6],
    ['Malayalam', MALAYALAM_ACTORS, 6],
    ['Kannada', KANNADA_ACTORS, 6],
    ['Bengali', BENGALI_ACTORS, 6],
    ['Hollywood', HOLLYWOOD_ACTORS, 4],
  ];

  for (const [industry, actors, score] of actorChecks) {
    for (const actor of actors) {
      const escaped = actor.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(text)) {
        scores[industry] = (scores[industry] || 0) + score;
        reasons.push(`Actor "${actor}" in ${industry}`);
        break;
      }
    }
  }

  // 3. Hollywood studio match
  for (const studio of HOLLYWOOD_STUDIOS) {
    const escaped = studio.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(text)) {
      scores['Hollywood'] = (scores['Hollywood'] || 0) + 6;
      reasons.push(`Studio "${studio}" is Hollywood`);
      break;
    }
  }

  // 4. Source-based detection
  if (source) {
    const src = source.toLowerCase();
    for (const s of HOLLYWOOD_SOURCES) {
      if (src.includes(s)) {
        scores['Hollywood'] = (scores['Hollywood'] || 0) + 4;
        reasons.push(`Source "${source}" is Hollywood`);
        break;
      }
    }
    for (const s of BOLLYWOOD_SOURCES) {
      if (src.includes(s)) {
        scores['Bollywood'] = (scores['Bollywood'] || 0) + 4;
        reasons.push(`Source "${source}" is Bollywood`);
        break;
      }
    }
    if (/indian\s+express|the\s+hindu|times\s+of\s+india|hindustan\s+times|ndtv|news18|indiatoday|india\s+today|the\s+quint/.test(src)) {
      scores['Bollywood'] = (scores['Bollywood'] || 0) + 2;
      reasons.push(`Source "${source}" is Indian media`);
    }
  }

  // 5. Box office context detection
  const boxOfficeText = /\bbox\s+office\b/i.test(text);
  if (boxOfficeText) {
    const indiaMentions = /\b(?:₹|indian|india|k?cr|crore|mumbai)\b/i.test(text);
    const hasIndianActor = ['Bollywood', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali'].some(ind => (scores[ind] || 0) > 0);
    const hasHollywoodActor = (scores['Hollywood'] || 0) > 0;

    if (indiaMentions || hasIndianActor) {
      scores['Bollywood'] = (scores['Bollywood'] || 0) + 3;
      reasons.push('Indian box office context');
    } else if (hasHollywoodActor) {
      scores['Hollywood'] = (scores['Hollywood'] || 0) + 3;
      reasons.push('Hollywood box office context');
    }
  }

  // 6. Determine winner
  let bestIndustry = 'MOVIE NEWS';
  let bestScore = 0;

  const allIndustries = ['Hollywood', 'Bollywood', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Bengali', 'OTT', 'TV Series'];

  for (const ind of allIndustries) {
    const sc = scores[ind] || 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestIndustry = ind;
    }
  }

  if (bestScore < 4) {
    console.log(
      `%c[NewsDetection] %cLOW CONFIDENCE%c\n  Title: "${title}"\n  → MOVIE NEWS (score ${bestScore})`,
      'color:#e50914; font-weight:bold',
      'color:#ffa500; font-weight:bold',
      'color:inherit'
    );
    return { industry: 'MOVIE NEWS', confidence: bestScore, reason: 'Low confidence - no strong indicators' } as DetectionResult;
  }

  const industryReasons = reasons.filter(r => {
    const indMatch = allIndustries.find(ind => r.includes(ind));
    return indMatch === bestIndustry;
  });
  const finalReason = industryReasons.length > 0 ? industryReasons.join('; ') : `Highest score (${bestScore})`;

  console.log(
    `%c[NewsDetection]%c\n  Title: "${title}"\n  → ${bestIndustry}\n  Score: ${bestScore}\n  Reason: ${finalReason}`,
    'color:#e50914; font-weight:bold',
    'color:inherit'
  );

  return { industry: bestIndustry as Industry | 'MOVIE NEWS', confidence: bestScore, reason: finalReason };
}
