import axios from 'axios';
import fs from 'fs';

const BASE_URL = 'http://localhost:6002/api/trainers';
const LOG_FILE = 'filter_test_results.txt';

function log(msg) {
  console.log(msg); // Keep console for progress
  fs.appendFileSync(LOG_FILE, msg + '\n');
}

async function runTests() {
  fs.writeFileSync(LOG_FILE, ''); // Clear file

  try {
    log('--- Fetching ALL Trainers (Baseline) ---');
    const all = await axios.get(BASE_URL, { params: { limit: 100 } });
    const trainers = all.data.trainers;
    log(`Total Trainers: ${trainers.length}`);
    fs.writeFileSync('trainers_dump.json', JSON.stringify(trainers, null, 2));


    if (trainers.length === 0) {
      log('No trainers found. Cannot test filters properly.');
      return;
    }

    // Pick samples for testing (try to find non-null values)
    const findSample = (pred) => trainers.find(pred) || trainers[0];

    const sampleName = trainers[0];
    const sampleCategory = findSample(t => t.domaine);
    const sampleCity = findSample(t => t.city);
    const sampleSpecialty = findSample(t => t.specialties && t.specialties.length > 0);
    const sampleCV = findSample(t => t.cv_type);
    const sampleStatus = findSample(t => t.social_status);

    const testCases = [
      { 
        name: 'Search (First Name)', 
        params: { search: sampleName.first_name },
        check: (t) => t.first_name.toLowerCase().includes(sampleName.first_name.toLowerCase())
      },
      { 
        name: 'Region (City)', 
        params: { region: sampleCity?.city },
        check: (t) => t.city === sampleCity?.city
      },
      { 
        name: 'Category (Domaine)', 
        params: { category: sampleCategory?.domaine },
        check: (t) => t.domaine === sampleCategory?.domaine
      },
      { 
        name: 'Specialty', 
        params: { specialty: sampleSpecialty?.specialties?.[0] },
        check: (t) => t.specialties.includes(sampleSpecialty?.specialties?.[0])
      },
      { 
        name: 'CV Type', 
        params: { cv_type: sampleCV?.cv_type },
        check: (t) => t.cv_type === sampleCV?.cv_type
      },
      {
        name: 'Professional Status (Freelance)',
        params: { professional_status: 'Freelance'},
        check: (t) => t.social_status === 'Freelance'
      },
      {
          name: 'Experience (3-5)',
          params: { years_experience: '3-5'},
          check: (t) => t.years_experience >= 3 && t.years_experience <= 5
      },
      {
        name: 'Availability (available) - Expecting Mismatch if DB is stale',
        params: { availability: 'available'},
        check: (t) => t.availability_status === 'available'
      },
      {
        name: 'Availability (busy) - Testing if DB reflects dynamic status',
        params: { availability: 'busy'},
        check: (t) => t.availability_status === 'busy'
      }
    ];

    for (const test of testCases) {
      const paramKey = Object.keys(test.params)[0];
      const paramValue = test.params[paramKey];

      if (!paramValue) {
        log(`\n⚠️  Skipping ${test.name} - Could not find a valid sample value in DB.`);
        continue;
      }

      log(`\nTesting ${test.name} | Param: ${paramKey} = "${paramValue}"`);
      
      try {
        const res = await axios.get(BASE_URL, { params: test.params });
        const results = res.data.trainers;
        log(`   Found: ${results.length}`);
        
        if (results.length > 0) {
            log(`   ✅ API responded with data.`);
            const invalid = results.filter(t => !test.check(t));
            if (invalid.length === 0) {
                 log(`   ✅ All returned items match the filter criterion.`);
            } else {
                 log(`   ❌ FOUND ITEMS NOT MATCHING FILTER!`);
                 log(`   Example mismatch: ID ${invalid[0].id}, Name: ${invalid[0].first_name}, Value: ${JSON.stringify(invalid[0])}`);
            }
        } else {
            log(`   ℹ️  No matches found.`);
        }

      } catch (err) {
        log(`   ❌ Request Failed: ${err.message}`);
      }
    }
    
    // Combined Test
    log('\n--- Combined Filter Test ---');
    if (sampleCategory && sampleCity) {
        const combinedParams = {
            category: sampleCategory.domaine,
            region: sampleCity.city
        };
        log(`Testing Category "${combinedParams.category}" + Region "${combinedParams.region}"`);
         const res = await axios.get(BASE_URL, { params: combinedParams });
         log(`Found: ${res.data.trainers.length}`);
    }

  } catch (error) {
    log(`Fatal Error: ${error.message}`);
  }
}

runTests();
