#!/usr/bin/env node

/**
 * 🚀 Script Deployment Otomatis untuk AI Music Web
 * Mendukung multiple platform hosting
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

// Warna untuk console output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
};

const log = {
  info: (msg) => console.log(`${colors.blue}ℹ${colors.reset} ${msg}`),
  success: (msg) => console.log(`${colors.green}✅${colors.reset} ${msg}`),
  warning: (msg) => console.log(`${colors.yellow}⚠${colors.reset} ${msg}`),
  error: (msg) => console.log(`${colors.red}❌${colors.reset} ${msg}`),
  title: (msg) => console.log(`\n${colors.bright}${colors.cyan}🚀 ${msg}${colors.reset}\n`)
};

// Platform deployment configurations
const platforms = {
  vercel: {
    name: 'Vercel',
    emoji: '🔷',
    check: () => {
      try {
        execSync('vercel --version', { stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    },
    install: () => {
      log.info('Installing Vercel CLI...');
      execSync('npm install -g vercel', { stdio: 'inherit' });
    },
    deploy: (prod = false) => {
      const cmd = prod ? 'vercel --prod' : 'vercel';
      execSync(cmd, { stdio: 'inherit' });
    }
  },
  netlify: {
    name: 'Netlify',
    emoji: '🟢',
    check: () => {
      try {
        execSync('netlify --version', { stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    },
    install: () => {
      log.info('Installing Netlify CLI...');
      execSync('npm install -g netlify-cli', { stdio: 'inherit' });
    },
    deploy: (prod = false) => {
      const cmd = prod ? 'netlify deploy --prod' : 'netlify deploy';
      execSync(cmd, { stdio: 'inherit' });
    }
  },
  railway: {
    name: 'Railway',
    emoji: '🚂',
    check: () => {
      try {
        execSync('railway --version', { stdio: 'ignore' });
        return true;
      } catch {
        return false;
      }
    },
    install: () => {
      log.info('Installing Railway CLI...');
      execSync('npm install -g @railway/cli', { stdio: 'inherit' });
    },
    deploy: () => {
      execSync('railway up', { stdio: 'inherit' });
    }
  }
};

// Utility functions
function checkNodeVersion() {
  const version = process.version;
  const major = parseInt(version.slice(1).split('.')[0]);
  if (major < 18) {
    log.error(`Node.js version ${version} detected. Please upgrade to Node.js 18 or higher.`);
    process.exit(1);
  }
  log.success(`Node.js version ${version} ✓`);
}

function checkPackageJson() {
  if (!fs.existsSync('package.json')) {
    log.error('package.json not found. Please run this script from the project root.');
    process.exit(1);
  }
  log.success('package.json found ✓');
}

function buildProject() {
  log.info('Building project...');
  try {
    execSync('npm run build', { stdio: 'inherit' });
    log.success('Build completed successfully!');
  } catch (error) {
    log.error('Build failed. Please fix the errors and try again.');
    process.exit(1);
  }
}

function checkDistFolder() {
  if (!fs.existsSync('dist')) {
    log.error('dist folder not found. Build may have failed.');
    process.exit(1);
  }
  log.success('dist folder found ✓');
}

function selectPlatform() {
  const args = process.argv.slice(2);
  const platformArg = args.find(arg => arg.startsWith('--platform='));
  
  if (platformArg) {
    const platformName = platformArg.split('=')[1];
    if (platforms[platformName]) {
      return platformName;
    } else {
      log.error(`Unknown platform: ${platformName}`);
      log.info('Available platforms: ' + Object.keys(platforms).join(', '));
      process.exit(1);
    }
  }

  // Interactive selection
  console.log('\n🎯 Select deployment platform:');
  Object.entries(platforms).forEach(([key, platform], index) => {
    console.log(`${index + 1}. ${platform.emoji} ${platform.name}`);
  });
  
  // For now, return vercel as default (in real implementation, use readline)
  log.info('Using Vercel as default platform. Use --platform=<name> to specify.');
  return 'vercel';
}

function deployToPlatform(platformKey, isProduction = false) {
  const platform = platforms[platformKey];
  
  log.title(`Deploying to ${platform.emoji} ${platform.name}`);
  
  // Check if CLI is installed
  if (!platform.check()) {
    log.warning(`${platform.name} CLI not found.`);
    platform.install();
  }
  
  // Deploy
  try {
    platform.deploy(isProduction);
    log.success(`Successfully deployed to ${platform.name}!`);
  } catch (error) {
    log.error(`Deployment to ${platform.name} failed.`);
    console.error(error.message);
    process.exit(1);
  }
}

// Main deployment function
function main() {
  log.title('AI Music Web Deployment Script');
  
  const args = process.argv.slice(2);
  const isProduction = args.includes('--prod') || args.includes('--production');
  const skipBuild = args.includes('--skip-build');
  
  // Pre-flight checks
  checkNodeVersion();
  checkPackageJson();
  
  // Build project (unless skipped)
  if (!skipBuild) {
    buildProject();
  }
  checkDistFolder();
  
  // Select and deploy to platform
  const platform = selectPlatform();
  deployToPlatform(platform, isProduction);
  
  log.success('🎉 Deployment completed successfully!');
  log.info('Your AI Music Web app is now live!');
}

// Handle errors
process.on('uncaughtException', (error) => {
  log.error('Unexpected error occurred:');
  console.error(error);
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  log.error('Unhandled promise rejection:');
  console.error(reason);
  process.exit(1);
});

// Run main function
if (require.main === module) {
  main();
}

module.exports = { platforms, deployToPlatform };