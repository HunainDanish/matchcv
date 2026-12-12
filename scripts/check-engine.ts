import { matchCv, jobSkills, yearsRequired, yearsInCv, textSkills } from '../src/match/engine';
import { SAMPLE_CV, SAMPLE_JOB } from '../src/match/sample';

const r = matchCv(SAMPLE_CV, SAMPLE_JOB);
console.log(JSON.stringify(r, null, 1));
console.log(jobSkills('Requirements:\n- Node.js, C++ and C#\n- .NET Core\nNice to have:\n- next.js')); 
console.log(textSkills('I used next.js and java, not javascript. Rest of the team was hiring.'));
console.log(yearsRequired('5+ years of professional experience'), yearsRequired('2-4 years experience in React'), yearsRequired('At least 3 years of React Native experience'));
console.log(yearsInCv('2015 – 2018 then 2017 - present'), yearsInCv('no dates'));
console.log(matchCv('', '').score, matchCv('hello', 'world').score);
console.log('edu', yearsInCv('Experience\nDev 2022 - 2024\nEducation\nBS CS\n2017 - 2021'), yearsInCv('BS Computer Science (2017 - 2021)\nDev at X 2021 - 2023'));
