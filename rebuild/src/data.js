export const projects = [
  {
    title: 'AgenticResearch',
    outcome: '4 coordinated agents · Search, read, write, and critique',
    previewStack: ['Python', 'LangChain', 'Tavily', 'Streamlit'],
    summary:
      'A multi-agent AI research platform that autonomously searches the web, extracts content, generates structured research reports, and evaluates report quality using specialized AI agents.',
    points: [
      'Designed and implemented a multi-agent workflow consisting of Search, Reader, Writer, and Critic agents using LangChain and Google Gemini.',
      'Integrated Tavily web search and BeautifulSoup-based content extraction to gather and process real-time information from online sources.',
      'Built an interactive Streamlit dashboard with live agent monitoring, execution tracking, and downloadable research reports.',
      'Developed an end-to-end research pipeline that automates information retrieval, report generation, and quality assessment.',
    ],
    stack: [
      'Python',
      'LangChain',
      'Google Gemini',
      'Tavily',
      'Streamlit',
      'BeautifulSoup',
      'Requests',
      'Prompt Engineering',
      'Multi-Agent Systems',
    ],
    link: 'https://github.com/Sandesh30-cloud/AgenticResearch',
  },

  {
    title: 'StockAnalyzer',
    outcome: 'SMA/RSI backtesting · Returns, drawdown, and trade-level results',
    previewStack: ['Python', 'FastAPI', 'Next.js', 'TypeScript'],
    summary: 'A full-stack FastAPI and Next.js platform for multi-stock analysis, technical signals, NLP news sentiment, and strategy backtesting.',
    points: [
      'Built SMA20/50 trend analysis, Buy/Sell/Hold signals, and multi-stock comparison dashboards.',
      'Added NLP news-sentiment classification alongside technical indicators.',
      'Built a Python SMA/RSI backtesting module reporting returns, maximum drawdown, win rate, and trade-level results.',
    ],
    stack: ['Python', 'FastAPI', 'Next.js', 'TypeScript', 'NLP', 'Backtesting'],
    link: 'https://github.com/Sandesh30-cloud/StockAnalyzer',
    live: 'https://stock-analyzer-snowy-five.vercel.app/',
  },
  {
    title: 'AquaSense Edge',
    outcome: '70% less calibration time · 5+ aquaculture parameters monitored',
    previewStack: ['ESP32', 'Raspberry Pi', 'AprilTag', 'RNN'],
    summary:
      'Offline-first aquaculture monitoring platform with IoT and edge ML.',
    points: [
      'Engineered real-time monitoring of 5+ aquaculture parameters using ESP32 and Raspberry Pi, with local storage and a live dashboard.',
      'Moved fish-length estimation to AprilTag-based measurement, cutting calibration time by 70%.',
      'Integrated an RNN deep-learning pipeline for early time-series anomaly detection.',
    ],
    stack: ['Python', 'ESP32', 'Raspberry Pi', 'AprilTag', 'ML', 'IoT'],
    link: 'Private repository – project developed in collaboration with industry partner; source code and documentation are not publicly available due to company confidentiality policies.',
  },
];

export const experienceHistory = [
  {
    role: 'AI Solutions & Automation Engineer',
    org: 'Singhania Enterprises',
    period: 'Nov 2026 – Present',
    summary: 'Build AI agent workflows across departments, connecting internal tools, APIs, and databases to automate repetitive processes.',
    points: [
      'Design and build AI agent workflows across departments to automate repetitive processes.',
      'Integrate agents with internal tools, APIs, and databases, and monitor accuracy and reliability.',
    ],
  },
  {
    role: 'Machine Learning Engineering Intern',
    org: 'FlyRank AI',
    period: 'Jul 2026 – Aug 2026 · Remote',
    summary: 'Engineered search-ranking features and compared three ML classifiers to identify pages needing a content refresh.',
    points: [
      'Cleaned and engineered search-ranking features with Python, Pandas, and scikit-learn.',
      'Compared Logistic Regression, Decision Tree, and Random Forest classifiers to identify pages needing a content refresh.',
    ],
  },
  {
    role: 'Web Development Intern',
    org: 'Prodigy Infotech',
    period: 'Dec 2023 – Jan 2024',
    summary: 'Built 5+ responsive web applications with REST APIs, optimized across 3+ major browsers and mobile/desktop devices.',
    points: [
      'Built and deployed 5+ responsive web applications with HTML, CSS, JavaScript, and REST APIs.',
      'Optimized responsiveness and API integration across 3+ major browsers and mobile/desktop devices.',
    ],
  },
];
export const experience = experienceHistory[0];

export const skills = {
  Languages: ['Python', 'SQL', 'JavaScript', 'TypeScript', 'C', 'HTML', 'CSS'],
  'GenAI / LLMs': ['LLMs', 'RAG', 'AI Agents', 'LangChain', 'LlamaIndex', 'Prompt Engineering', 'ChromaDB'],
  'ML / Data': ['PyTorch', 'TensorFlow', 'Keras', 'scikit-learn', 'Hugging Face', 'NLP', 'NumPy', 'Pandas', 'EDA', 'Feature Engineering', 'Power BI'],
  'Web / APIs': ['FastAPI', 'Next.js', 'Node.js', 'Express.js', 'Streamlit', 'REST APIs', 'WebSockets'],
  'Cloud / Databases': ['AWS', 'Docker', 'CI/CD', 'PostgreSQL', 'MySQL', 'MongoDB', 'Firebase', 'Git', 'Linux'],
  'IoT / Vision': ['Raspberry Pi', 'ESP32', 'AprilTag', 'Computer Vision', 'Edge ML'],
};

export const certifications = [
  {
    title: 'AWS Cloud Practitioner Essentials',
    url: 'https://drive.google.com/file/d/1Pg8sMs27X3M5N3vP-dVNN0D9i0b5Cm9x/view?usp=sharing',
  },
  {
    title: 'IBM Data Fundamentals Certification',
    url: 'https://www.credly.com/badges/f7e75bd6-6637-47cd-aa5e-5e5d69e95a7f/public_url',
  },
  {
    title: 'Udemy: Data Science, Machine Learning & NLP Certification',
    url: 'https://drive.google.com/file/d/1gtZpcRn3dU-GtpBEXPmBgyDhLbpURIQx/view?usp=sharing',
  },
];

export const profiles = [
  {
    label: 'GitHub',
    url: 'https://github.com/Sandesh30-cloud',
    handle: '@Sandesh30-cloud',
  },
  {
    label: 'LinkedIn',
    url: 'https://linkedin.com/in/sandeshyesane/',
    handle: 'sandeshyesane',
  },
  {
    label: 'LeetCode',
    url: 'https://leetcode.com/u/Lazy_Coder04/',
    handle: 'Lazy_Coder04',
  },
  {
    label: 'Instagram',
    url: 'https://www.instagram.com/sandesh._04',
    handle: '@sandesh._04',
  },
];

export const githubRepos = [
  {
    name: 'Automated-fish-length-detection',
    url: 'https://github.com/Sandesh30-cloud/Automated-fish-length-detection',
    description:
      'Automated fish length detection using AprilTags for edge devices.',
    language: 'Python',
  },
  {
    name: 'DSA',
    url: 'https://github.com/Sandesh30-cloud/DSA',
    description:
      'DSA LeetCode solutions and problem-solving practice repository.',
    language: 'Python',
  },
];
