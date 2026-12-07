-- ============================================================================
-- Seed Data: Audited Authentic Academic Research Papers
-- File: supabase/seed/001_research_papers.sql
-- Target Table: public.research_papers
-- Columns: title, authors, abstract, project_domain, paper_url, published_year
--
-- SAFETY GUARANTEES:
-- 1. Safe & repeatable: uses `WHERE NOT EXISTS` by exact `title` so re-running
--    will never create duplicates or overwrite existing records.
-- 2. Does NOT delete, truncate, or modify any existing rows or tables.
-- 3. Run in Supabase Dashboard -> SQL Editor (after ensuring the authenticated
--    SELECT RLS policy on `research_papers` from 001_phase5_additive_tables_and_rls.sql
--    is active).
-- ============================================================================

INSERT INTO public.research_papers (
  title,
  authors,
  abstract,
  project_domain,
  paper_url,
  published_year
)
SELECT
  v.title,
  v.authors,
  v.abstract,
  v.project_domain,
  v.paper_url,
  v.published_year
FROM (
  VALUES
    (
      'Deep Knowledge Tracing',
      'Chris Piech, Jonathan Bassen, Jonathan Huang, Surya Ganguli, Mehran Sahami, Leonidas Guibas, Jascha Sohl-Dickstein',
      'Applies recurrent neural networks (LSTMs) to model student knowledge over time as learners interact with educational coursework, capturing latent skill mastery without manual domain encoding.',
      'AI/ML',
      'https://arxiv.org/abs/1506.05908',
      2015
    ),
    (
      'A Self-Attentive Model for Knowledge Tracing',
      'Shalini Pandey, George Karypis',
      'Introduces Self-Attentive Knowledge Tracing (SAKT) to identify relevant past student interactions via self-attention when predicting mastery and future exercise performance.',
      'AI/ML',
      'https://arxiv.org/abs/1907.06837',
      2019
    ),
    (
      'Context-Aware Attentive Knowledge Tracing',
      'Aritra Ghosh, Neil Heffernan, Andrew S. Lan',
      'Proposes Attentive Knowledge Tracing (AKT), coupling monotonic attention mechanisms with Rasch model-based embeddings to capture forgetting and concept difficulty.',
      'AI/ML',
      'https://doi.org/10.1145/3394486.3403282',
      2020
    ),
    (
      'A Survey of Knowledge Tracing: Models, Variants, and Applications',
      'Shuanghong Shen, Qi Liu, Zhenya Huang, Yonghe Zheng, Minghao Yin, Minjuan Wang, Enhong Chen',
      'Comprehensive survey categorizing Bayesian, logistic, and deep knowledge tracing models, cognitive variants, open-source toolkits, and adaptive learning applications.',
      'Research',
      'https://doi.org/10.1109/TLT.2024.3383325',
      2024
    ),
    (
      'ChatGPT for Good? On Opportunities and Challenges of Large Language Models for Education',
      'Enkelejda Kasneci, Kathrin Seßler, Stefan Küchemann, Maria Bannert, Daryna Dementieva, Frank Fischer, Urs Gasser, Georg Groh, Stephan Günnemann, Eyke Hüllermeier, Stephan Krusche, Gitta Kutyniok, Tilman Michaeli, Claudia Nerdel, Jürgen Pfeffer, Oleksandra Poquet, Michael Sailer, Albrecht Schmidt, Tina Seidel, Matthias Stadler, Jochen Weller, Jochen Kuhn, Gjergji Kasneci',
      'Examines pedagogical opportunities and ethical challenges of large language models for personalized tutoring, curriculum support, academic writing, and bias mitigation.',
      'Education',
      'https://doi.org/10.1016/j.lindif.2023.102274',
      2023
    ),
    (
      'Large Language Models for Education: A Survey and Outlook',
      'Shen Wang, Tianlong Xu, Hang Li, Chaoli Zhang, Joleen Liang, Jiliang Tang, Philip S. Yu, Qingsong Wen',
      'Reviews LLM applications across student assistance, adaptive learning, automated assessment, educational benchmarks, and deployment risks in higher education.',
      'AI/ML',
      'https://arxiv.org/abs/2403.18105',
      2024
    ),
    (
      'Large Language Models for Education: A Survey',
      'Hanyi Xu, Wensheng Gan, Zhenlian Qi, Jiayang Wu, Philip S. Yu',
      'Systematic review of smart education powered by large language models, covering integration architectures, personalized guidance, and open research challenges.',
      'Education',
      'https://arxiv.org/abs/2405.13001',
      2024
    ),
    (
      'Systematic review of research on artificial intelligence applications in higher education – where are the educators?',
      'Olaf Zawacki-Richter, Victoria I. Marín, Melissa Bond, Franziska Gouverneur',
      'Synthesizes 146 studies on AI in higher education across profiling and prediction, assessment, adaptive personalization, and intelligent tutoring systems.',
      'Education',
      'https://doi.org/10.1186/s41239-019-0171-0',
      2019
    ),
    (
      'Panorama of Recommender Systems to Support Learning',
      'Hendrik Drachsler, Katrien Verbert, Olga C. Santos, Nikos Manouselis',
      'Classifies technology-enhanced learning recommender systems, evaluation metrics, and learner-centered design considerations for academic resource recommendation.',
      'Research',
      'https://doi.org/10.1007/978-1-4899-7637-6_12',
      2015
    ),
    (
      'Recommender systems in e-learning environments: a survey of the state-of-the-art and possible extensions',
      'Aleksandra Klašnja-Milićević, Mirjana Ivanović, Alexandros Nanopoulos',
      'Surveys collaborative, content-based, and hybrid e-learning recommender architectures for personalizing web-based learning portals and student pathways.',
      'Web Development',
      'https://doi.org/10.1007/s10462-015-9440-z',
      2015
    ),
    (
      'Graph-Enhanced Hierarchical Reinforcement Learning for Goal-oriented Learning Path Recommendation',
      'Qingyao Li, Wei Xia, Li''ang Yin, Jian Shen, Renting Rui, Weinan Zhang, Xianyu Chen, Ruiming Tang, Yong Yu',
      'Frames goal-oriented learning path recommendation over prerequisite concept graphs using hierarchical reinforcement learning to sequence optimal study steps.',
      'AI/ML',
      'https://doi.org/10.1145/3583780.3614897',
      2023
    ),
    (
      'Course Recommender Systems Need to Consider the Job Market',
      'Jibril Frej, Anna Dai, Syrielle Montariol, Antoine Bosselut, Tanja Käser',
      'Demonstrates how aligning university course and project recommendations with real-world labor market skill demand closes student skill gaps using LLMs and RL.',
      'Data Science',
      'https://doi.org/10.1145/3626772.3657847',
      2024
    ),
    (
      'Educational data mining and learning analytics: An updated survey',
      'Cristóbal Romero, Sebastián Ventura',
      'Comprehensive survey of educational data mining and learning analytics methods, datasets, predictive modeling, and student outcome analysis.',
      'Data Science',
      'https://doi.org/10.1002/widm.1355',
      2020
    ),
    (
      'Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks',
      'Patrick Lewis, Ethan Perez, Aleksandra Piktus, Fabio Petroni, Vladimir Karpukhin, Naman Goyal, Heinrich Küttler, Mike Lewis, Wen-tau Yih, Tim Rocktäschel, Sebastian Riedel, Douwe Kiela',
      'Introduces Retrieval-Augmented Generation (RAG), combining dense vector retrieval over external corpora with sequence-to-sequence generation to ground responses.',
      'AI/ML',
      'https://arxiv.org/abs/2005.11401',
      2020
    ),
    (
      'A Review on TinyML: State-of-the-Art and Prospects',
      'Partha Pratim Ray',
      'Surveys TinyML hardware, edge inference frameworks, quantization techniques, and microcontroller deployment patterns for low-power IoT systems.',
      'IoT',
      'https://doi.org/10.1016/j.jksuci.2021.11.019',
      2022
    ),
    (
      'Benchmarking TinyML Systems: Challenges and Direction',
      'Colby R. Banbury, Vijay Janapa Reddi, Max Lam, William Fu, Amin Fazel, Jeremy Holleman, Xinyuan Huang, Robert Hurtado, David Kanter, Anton Lokhmotov, David Patterson, Danilo Pau, Jae-sun Seo, Jeff Sieracki, Urmish Thakker, Marian Verhelst, Poonam Yadav',
      'Outlines latency, memory, and energy benchmarking standards for executing machine learning inference on ultra-low-power microcontroller edge devices.',
      'IoT',
      'https://arxiv.org/abs/2003.04821',
      2020
    ),
    (
      'Evaluating Progressive Web App Accessibility for People with Disabilities',
      'Konstantinos I. Roumeliotis, Nikolaos D. Tselikas',
      'Evaluates Progressive Web App (PWA) architectures against WCAG accessibility standards across web and mobile client environments (DOI: 10.3390/network2020022).',
      'Mobile Development',
      'https://www.mdpi.com/2673-8732/2/2/22',
      2022
    )
) AS v(title, authors, abstract, project_domain, paper_url, published_year)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.research_papers rp
  WHERE rp.title = v.title
);
