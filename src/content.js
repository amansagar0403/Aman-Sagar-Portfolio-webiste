// Everything written on the site lives here. Edit this file to update it.

export const email = 'amansagar0403@gmail.com';
export const resume = './Aman-Sagar-Resume.pdf';

export const links = [
  { label: 'GitHub', href: 'https://github.com/amansagar0403' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/amansagar0403/' },
  { label: 'LeetCode', href: 'https://leetcode.com/u/a_sagar7688/' },
];

export const job = {
  place: 'Oracle Financial Services Software',
  role: 'Associate Consultant',
  when: 'June 2025 to now',
  done: [
    {
      what: 'Led the design and build of a log search and monitoring system',
      how: 'Client teams can trace a single transaction by its ID, find why it failed and see what is slow. Built with Spring Boot, REST APIs, JPA and Maven.',
    },
    {
      what: 'Built and improved more than 20 banking services in production',
      how: 'Oracle Service Bus, WebLogic, XQuery and Oracle Database, with Java callouts that cache results to avoid repeated database calls.',
    },
    {
      what: 'Building backend components for an AI project',
      how: 'Python and FastAPI on Oracle Cloud, alongside my client work.',
    },
  ],
};

export const earlier = [
  { place: 'New Bharat Music House', role: 'Full-stack developer intern', body: 'Rebuilt the brand’s website, front end and back end.' },
  { place: 'Samnic Tech', role: 'Graphic designer intern', body: 'Designed social media and marketing campaign graphics.' },
];

// Add an href to show a link to the code. shape picks what the cubes build (see scene.js).
export const projects = [
  {
    name: 'Banking Application',
    shape: 'services',
    body: 'A banking platform split into 8 services that run and deploy separately: users, accounts, transactions, transfers, loans and cards among them.',
    part: 'Team project. I developed REST APIs with login, role-based access and secure calls between services, and built the front end.',
    stack: 'Java, Spring Boot, JPA, Oracle SQL, JavaScript',
  },
  {
    name: 'Diabetes Manager',
    shape: 'glucose',
    body: 'Predicts glucose levels from sensor, insulin and meal data, then uses GPT-3.5 to turn unexpected readings into food and lifestyle suggestions.',
    part: 'Team project. I led the machine learning. The best risk classifier, a random forest, reached up to 98% accuracy, and data was split by time so the model never trained on the future.',
    stack: 'Python, PyTorch, scikit-learn, Flask, React',
  },
  {
    name: 'SmartDoc',
    shape: 'page',
    body: 'Upload a document to classify it, search it even with typos, or ask it a question.',
    part: 'I fine-tuned the DistilBERT classifier on news articles, where it reached 94% accuracy.',
    stack: 'Python, DistilBERT, TF-IDF, Streamlit',
    href: 'https://github.com/amansagar0403/SmartDoc',
  },
  {
    name: 'Alumni Connect',
    shape: 'groups',
    body: 'Helps Shiv Nadar University students find alumni, message them and see the internships they post.',
    part: 'Team project. I built most of the interface: sign-up, profiles, the feed, user search and internship listings.',
    stack: 'Next.js, TypeScript, Supabase, Sendbird',
    href: 'https://github.com/amansagar0403/SNU_CONNECT-MAIN-',
  },
];

// The paper shown with the portrait.
export const shown = {
  question: 'Is this me, or a photo of a screen?',
  body: 'Photographing a monitor is an easy way to pass a copy off as an original. The model in this paper looks for the traces a screen leaves behind. Right of the line, I look as if you had shot me off a monitor.',
  result: '82% accuracy and 95% precision',
  title: 'Domain Generalized Recaptured Screen Image Identification Using SWIN Transformer',
  href: 'https://arxiv.org/abs/2407.17170',
};

export const alsoWrote = [
  {
    title: 'Swin Transformer for Robust Differentiation of Real and Synthetic Images: Intra- and Inter-Dataset Analysis',
    note: 'arXiv, September 2024. 97–99% accuracy across the datasets tested.',
    href: 'https://arxiv.org/abs/2409.04734',
  },
  {
    title: 'Enhancing Image Authenticity Detection: Swin Transformers and Color Frame Analysis for CGI vs. Real Images',
    note: 'arXiv, September 2024',
    href: 'https://arxiv.org/abs/2409.04742',
  },
  {
    title: 'Integrating Deep Feature Extraction and Hybrid ResNet-DenseNet Model for Multi-Class Abnormality Detection in Endoscopic Images',
    note: 'arXiv, October 2024, first author',
    href: 'https://arxiv.org/abs/2410.18457',
  },
  {
    title: 'FHORF: spotting ransomware early from a processor’s hardware counters, with a random forest',
    note: 'Up to 98.78% accuracy, sampling every 30 ms. I led the data preparation and modelling.',
  },
];

export const skills = [
  ['Languages', 'Java, Python, JavaScript, SQL'],
  ['Backend', 'Spring Boot, JPA, REST APIs, FastAPI, Oracle Database, Oracle Service Bus'],
  ['Machine learning', 'PyTorch, scikit-learn, TensorFlow'],
  ['Front end', 'React, HTML, CSS'],
];

export const education = [
  ['B.Tech in Computer Science', 'Shiv Nadar University, 2021 to 2025'],
  ['Oracle Cloud Infrastructure 2026 Certified Foundations Associate', 'Certification'],
];
