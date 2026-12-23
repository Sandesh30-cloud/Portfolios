export const projects = [
  {
    title: 'AgenticResearch',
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
    summary:
      'A stock comparison and financial analysis platform that helps retail investors evaluate company fundamentals, compare key financial metrics, and make data-driven investment decisions.',
    points: [
      'Developed a unified platform to compare multiple stocks using real-time pricing, financial statements, and key performance metrics.',
      'Designed interactive dashboards with charts, comparison tables, and investor holding analysis to simplify data-driven decisions.',
      'Implemented a rule-based recommendation engine for short-term and long-term investment insights based on financial indicators.',
    ],
    stack: [
      'React (TypeScript)',
      'Tailwind CSS',
      'Flask',
      'Python',
      'Chart.js',
      'Recharts',
      'yfinance',
      'REST APIs',
    ],
    link: 'https://github.com/Sandesh30-cloud/StockAnalyzer',
    live: 'https://stock-analyzer-snowy-five.vercel.app/',
  },
  {
    title: 'Matsyavan - Industry Sponsored Final Year Project',
    summary:
      'Offline-first aquaculture monitoring platform with IoT and edge ML.',
    points: [
      'Developed real-time monitoring with IoT sensors, local storage, and dashboard visualization.',
      'Prototyped stereo vision-based fish-length estimation using OpenCV with calibrated dual cameras; transitioned to AprilTag-based measurement to reduce calibration overhead and improve edge inference efficiency.',
      'Integrated RNN-based temporal analysis and prediction pipeline.',
      'Deployed Raspberry Pi Zero 2W + ESP32 for edge processing and Raspberry Pi 4 for aggregation.',
    ],
    stack: ['Python', 'TypeScript', 'Tailwind CSS', 'OpenCV', 'ML', 'IoT'],
    link: 'Private repository – project developed in collaboration with industry partner; source code and documentation are not publicly available due to company confidentiality policies.',
  },
];

export const experience = {
  role: 'Web Development Intern',
  org: 'Prodigy Infotech',
  period: '2024',
  points: [
    'Developed and deployed interactive web pages using HTML, CSS, and JavaScript.',
    'Implemented responsive front-end designs with cross-browser compatibility and performance optimization.',
    'Integrated APIs for dynamic content rendering and better user experience.',
  ],
};

export const skills = {
  Languages: ['Python', 'SQL', 'JavaScript', 'TypeScript'],

  'GenAI / LLMs': [
    'LangChain',
    'LangGraph',
    'Google Gemini',
    'RAG (Retrieval-Augmented Generation)',
    'Agentic AI',
    'Multi-Agent Systems',
    'Prompt Engineering',
    'Tool Calling',
    'Function Calling',
    'Vector Databases',
    'Embeddings',
    'AI Agents',
    'LLM Application Development',
  ],

  'ML / Data': [
    'NumPy',
    'Pandas',
    'Scikit-learn',
    'TensorFlow',
    'Keras',
    'EDA',
    'Feature Engineering',
    'Model Evaluation',
    'Data Visualization',
  ],

  Backend: [
    'Node.js',
    'Express.js',
    'REST APIs',
    'MongoDB',
    'API Integration',
    'Authentication',
  ],

  Tools: [
    'Git',
    'GitHub',
    'Docker',
    'Linux',
    'VS Code',
    'Cursor',
    'Firebase',
    'Postman',
    'Jupyter Notebook',
    'Jupyter Lab',
    'Streamlit',
    'Tavily',
    'BeautifulSoup',
    'uv',
    'Virtual Environments',
  ],

  Databases: ['MongoDB', 'ChromaDB', 'Vector Databases'],

  IoT: [
    'Raspberry Pi',
    'ESP32',
    'Sensor Integration',
    'Edge Processing',
    'Computer Vision',
  ],
};

export const certifications = [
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
    url: 'https://linkedin.com/in/sandesh-yesane-644396259/',
    handle: 'sandesh-yesane-644396259',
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
