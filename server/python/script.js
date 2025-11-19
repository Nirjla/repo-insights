// const fs = require('fs');
// const path = require('path');

// // Function to generate random integers within a range
// function getRandomInt(min, max) {
//       return Math.floor(Math.random() * (max - min + 1)) + min;
// }

// // Function to calculate HealthScore from vulnerabilities (or generate random for simplicity)
// function calculateHealthScore(critical, high, medium, low) {
//       // For example: a simple formula can be created based on vulnerabilities count
//       return Math.max(0, 100 - (critical * 2 + high * 1.5 + medium + low * 0.5));
// }

// // Generate random rows of data
// const numRows = 10000;  // Number of data rows to generate
// const data = [];

// for (let i = 0; i < numRows; i++) {
//       const outdatedPercentage = getRandomInt(0, 100);
//       const criticalVulnerabilities = getRandomInt(0, 10);
//       const highVulnerabilities = getRandomInt(0, 10);
//       const mediumVulnerabilities = getRandomInt(0, 10);
//       const lowVulnerabilities = getRandomInt(0, 10);
//       const healthScore = calculateHealthScore(criticalVulnerabilities, highVulnerabilities, mediumVulnerabilities, lowVulnerabilities);

//       data.push({
//             outdatedPercentage,
//             criticalVulnerabilities,
//             highVulnerabilities,
//             mediumVulnerabilities,
//             lowVulnerabilities,
//             healthScore: healthScore.toFixed(1) // Health score rounded to 1 decimal place
//       });
// }

// // Create CSV content from data
// const csvHeader = 'OutdatedPercentage,CriticalVulnerabilities,HighVulnerabilities,MediumVulnerabilities,LowVulnerabilities,HealthScore\n';
// const csvRows = data.map(row =>
//       `${row.outdatedPercentage},${row.criticalVulnerabilities},${row.highVulnerabilities},${row.mediumVulnerabilities},${row.lowVulnerabilities},${row.healthScore}`
// ).join('\n');

// // Define the output file path
// const outputFilePath = path.join(__dirname, 'dependency_health_data.csv');

// // Write the CSV content to the file
// fs.writeFileSync(outputFilePath, csvHeader + csvRows, 'utf8');

// console.log('CSV file with random data has been created successfully!');

const fs = require('fs');
const csv = require('csv-parser');
const results = [];

fs.createReadStream('raw-repo-data-two.csv')
      .pipe(csv())
      .on('data', (data) => {
            // Convert string numbers to integers
            const dependenciesCount = parseInt(data.dependenciesCount);
            const criticalVulnerabilities = parseInt(data.criticalVulnerabilities);
            const highVulnerabilities = parseInt(data.highVulnerabilities);
            const mediumVulnerabilities = parseInt(data.mediumVulnerabilities);
            const lowVulnerabilities = parseInt(data.lowVulnerabilities);

            // Parse outdated dependencies (assuming it's a JSON array in the CSV)
            let outdatedDependenciesCount = 0;
            try {
                  outdatedDependenciesCount = JSON.parse(data.outdatedDependencies).length;
            } catch (error) {
                  // If parsing fails, assume 0 outdated dependencies
                  outdatedDependenciesCount = 0;
            }

            // Calculate outdated percentage
            const outdatedPercentage = dependenciesCount > 0
                  ? Math.min(Math.round((outdatedDependenciesCount / dependenciesCount) * 100), 100)
                  : 0;

            // Calculate vulnerability ratios
            const criticalRatio = dependenciesCount > 0 ? criticalVulnerabilities / dependenciesCount : 0;
            const highRatio = dependenciesCount > 0 ? highVulnerabilities / dependenciesCount : 0;
            const mediumRatio = dependenciesCount > 0 ? mediumVulnerabilities / dependenciesCount : 0;
            const lowRatio = dependenciesCount > 0 ? lowVulnerabilities / dependenciesCount : 0;

            // Calculate health score
            let healthScore = 100 - (
                  50 * criticalRatio +
                  30 * highRatio +
                  15 * mediumRatio +
                  5 * lowRatio +
                  0.5 * outdatedPercentage
            );

            // Ensure health score is between 0 and 100
            healthScore = Math.max(0, Math.min(100, Math.round(healthScore * 100) / 100));

            const row = {
                  OutdatedPercentage: outdatedPercentage,
                  CriticalVulnerabilities: criticalVulnerabilities,
                  HighVulnerabilities: highVulnerabilities,
                  MediumVulnerabilities: mediumVulnerabilities,
                  LowVulnerabilities: lowVulnerabilities,
                  HealthScore: healthScore
            };

            results.push(row);
      })
      .on('end', () => {
            console.log('CSV data processed:', results.length, 'repositories');

            // Create CSV content
            const csvHeader = 'OutdatedPercentage,CriticalVulnerabilities,HighVulnerabilities,MediumVulnerabilities,LowVulnerabilities,HealthScore\n';

            // Create CSV rows - only include the fields we want in the output
            const csvRows = results.map(row => {
                  return `${row.OutdatedPercentage},${row.CriticalVulnerabilities},${row.HighVulnerabilities},${row.MediumVulnerabilities},${row.LowVulnerabilities},${row.HealthScore}`;
            }).join('\n');

            // Write to file
            fs.writeFileSync('repository_health_data_two.csv', csvHeader + csvRows, 'utf8');

      })
      .on('error', (error) => {
            console.error('Error reading CSV:', error);
      });