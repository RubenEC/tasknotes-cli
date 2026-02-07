const TaskNotesAPI = require('../lib/api');
const { showSuccess, showError, formatPreview, normalizeTaskData } = require('../lib/utils');
const ora = require('ora');

async function handler(text) {
  if (!text || !text.trim()) {
    showError('Please provide task text');
    process.exit(1);
  }

  const api = new TaskNotesAPI();
  const spinner = ora('Creating task...').start();

  try {
    // Test connection first
    const connected = await api.testConnection();
    if (!connected) {
      spinner.fail('Cannot connect to TaskNotes API');
      showError('Make sure TaskNotes is running with API enabled');

      // Try to auto-discover
      spinner.start('Searching for TaskNotes API...');
      try {
        const discovered = await api.autoDiscover();
        spinner.succeed(`Found TaskNotes API at ${discovered.host}:${discovered.port}`);
        showSuccess('Configuration updated automatically');
      } catch (error) {
        spinner.fail('Could not find TaskNotes API');
        showError('Please check your configuration with: tn config');
        process.exit(1);
      }
    }

    // Parse the text via NLP, then normalize and create with corrected data
    spinner.text = 'Parsing task...';
    const parseResult = await api.parseText(text);
    const parsed = parseResult.parsed;

    spinner.text = 'Creating task...';
    const taskData = normalizeTaskData(parsed);
    const result = await api.createTaskFromData(taskData);

    spinner.succeed('Task created successfully!');

    // Show what was created
    console.log('\nCreated task:');
    console.log(`  Title: ${result.title}`);
    console.log(`  File: ${result.path || result.id}`);

    if (parsed) {
      console.log('\nParsed fields:');
      console.log(formatPreview(parsed));
    }

  } catch (error) {
    spinner.fail('Failed to create task');
    showError(error.message);
    process.exit(1);
  }
}

module.exports = { handler };