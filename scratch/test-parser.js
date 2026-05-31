// Pure JS validation script to verify the regex and parser logic

const DOMAIN_TO_SERVICE_MAP = {
  'netflix.com': 'Netflix',
  'spotify.com': 'Spotify',
  'amazon.in': 'Amazon Prime',
  'amazon.com': 'Amazon Prime',
  'apple.com': 'Apple',
  'google.com': 'Google One',
  'microsoft.com': 'Microsoft 365',
  'hotstar.com': 'Disney+ Hotstar',
  'disneyplus.com': 'Disney+',
  'anthropic.com': 'Claude Pro',
  'primevideo.com': 'Prime Video',
  'youtube.com': 'YouTube Premium',
  'notion.so': 'Notion',
  'figma.com': 'Figma',
  'github.com': 'GitHub',
  'dropbox.com': 'Dropbox',
  'adobe.com': 'Adobe Creative Cloud',
  'linkedin.com': 'LinkedIn Premium',
  'zoom.us': 'Zoom',
  'slack.com': 'Slack',
};

function mapDomainToService(sender) {
  const email = sender.toLowerCase();
  for (const [domain, service] of Object.entries(DOMAIN_TO_SERVICE_MAP)) {
    if (email.includes(domain)) {
      return service;
    }
  }
  const match = email.match(/@(?:[a-z0-9-]+\.)*([a-z0-9-]+)\.[a-z]{2,}/i);
  if (match && match[1]) {
    return match[1].charAt(0).toUpperCase() + match[1].slice(1);
  }
  return 'Unknown Subscription';
}

function extractAmount(text) {
  const amountRegex = /(?:₹|INR\s*|Rs\.?\s*)\s*([\d,]+(?:\.\d{2})?)|(?:\$|USD\s*)\s*([\d.]+)/gi;
  let match;
  let inrAmount = 0;
  
  while ((match = amountRegex.exec(text)) !== null) {
    if (match[1]) {
      const cleanNum = parseFloat(match[1].replace(/,/g, ''));
      if (!isNaN(cleanNum) && cleanNum > 0) {
        inrAmount = cleanNum;
        break;
      }
    } else if (match[2]) {
      const cleanNum = parseFloat(match[2]);
      if (!isNaN(cleanNum) && cleanNum > 0) {
        inrAmount = Math.round(cleanNum * 84);
        break;
      }
    }
  }

  if (inrAmount === 0) {
    const simpleRegex = /(?:price|total|charge|amount|billed|billing)\s*(?::|=|\s)\s*(?:₹|\$)?\s*([\d,]+(?:\.\d{2})?)/i;
    const simpleMatch = text.match(simpleRegex);
    if (simpleMatch && simpleMatch[1]) {
      const cleanNum = parseFloat(simpleMatch[1].replace(/,/g, ''));
      if (!isNaN(cleanNum)) {
        inrAmount = text.includes('$') || text.toLowerCase().includes('usd')
          ? Math.round(cleanNum * 84)
          : cleanNum;
      }
    }
  }

  return { amount: inrAmount || 199, currency: 'INR' };
}

function detectBillingCycle(text) {
  const lowercase = text.toLowerCase();
  if (
    lowercase.includes('yearly') ||
    lowercase.includes('annual') ||
    lowercase.includes('every year') ||
    lowercase.includes('/year') ||
    lowercase.includes('per year') ||
    lowercase.includes('1 year') ||
    lowercase.includes('12 months')
  ) {
    return 'yearly';
  }
  if (
    lowercase.includes('quarterly') ||
    lowercase.includes('every 3 months') ||
    lowercase.includes('3 months') ||
    lowercase.includes('3-month')
  ) {
    return 'quarterly';
  }
  return 'monthly';
}

function calculateNextRenewal(billedDate, cycle) {
  const nextDate = new Date(billedDate);
  if (cycle === 'yearly') {
    nextDate.setFullYear(nextDate.getFullYear() + 1);
  } else if (cycle === 'quarterly') {
    nextDate.setMonth(nextDate.getMonth() + 3);
  } else {
    nextDate.setMonth(nextDate.getMonth() + 1);
  }
  const yyyy = nextDate.getFullYear();
  const mm = String(nextDate.getMonth() + 1).padStart(2, '0');
  const dd = String(nextDate.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

// TEST CASES
const mockEmails = [
  {
    sender: 'billing@netflix.com',
    subject: 'Your Netflix Invoice receipt',
    body: 'Hi User, Your monthly membership has renewed. You have been charged ₹649 for Premium plan. Thank you!',
    date: new Date('2026-05-20'),
    expected: { name: 'Netflix', amount: 649, cycle: 'monthly', next_renewal: '2026-06-20' }
  },
  {
    sender: 'no-reply@spotify.com',
    subject: 'Spotify Premium Payment Confirmation',
    body: 'Thanks for purchasing Premium Individual. Amount: Rs. 119/month. Next payment will occur on next month.',
    date: new Date('2026-05-25'),
    expected: { name: 'Spotify', amount: 119, cycle: 'monthly', next_renewal: '2026-06-25' }
  },
  {
    sender: 'accounts@anthropic.com',
    subject: 'Claude Pro Subscription Active',
    body: 'Your subscription to Claude Pro is active. Charge: $20.00 USD. Thank you for your payment.',
    date: new Date('2026-05-15'),
    expected: { name: 'Claude Pro', amount: 1680, cycle: 'monthly', next_renewal: '2026-06-15' } // 20 * 84 = 1680
  },
  {
    sender: 'auto-confirm@amazon.in',
    subject: 'Your Amazon Prime annual subscription has been renewed',
    body: 'Thank you for your payment of INR 1,499.00 for your annual Prime subscription. Your subscription is valid until next year.',
    date: new Date('2026-01-10'),
    expected: { name: 'Amazon Prime', amount: 1499, cycle: 'yearly', next_renewal: '2027-01-10' }
  }
];

console.log("Running Parser Mock Tests...");
let failed = 0;

mockEmails.forEach((tc, idx) => {
  const serviceName = mapDomainToService(tc.sender);
  const combinedText = `${tc.subject}\n${tc.body}`;
  const { amount } = extractAmount(combinedText);
  const cycle = detectBillingCycle(combinedText);
  const next_renewal = calculateNextRenewal(tc.date, cycle);

  console.log(`\nTest #${idx + 1}: ${serviceName}`);
  console.log(`- Parsed: Amount = ₹${amount}, Cycle = ${cycle}, Next Renewal = ${next_renewal}`);
  console.log(`- Target: Amount = ₹${tc.expected.amount}, Cycle = ${tc.expected.cycle}, Next Renewal = ${tc.expected.next_renewal}`);

  let tcFailed = false;
  if (serviceName !== tc.expected.name) {
    console.error(`  FAIL: serviceName was "${serviceName}" instead of "${tc.expected.name}"`);
    tcFailed = true;
  }
  if (amount !== tc.expected.amount) {
    console.error(`  FAIL: amount was ${amount} instead of ${tc.expected.amount}`);
    tcFailed = true;
  }
  if (cycle !== tc.expected.cycle) {
    console.error(`  FAIL: cycle was ${cycle} instead of ${tc.expected.cycle}`);
    tcFailed = true;
  }
  if (next_renewal !== tc.expected.next_renewal) {
    console.error(`  FAIL: next_renewal was ${next_renewal} instead of ${tc.expected.next_renewal}`);
    tcFailed = true;
  }

  if (tcFailed) failed++;
  else console.log(`  PASS!`);
});

console.log(`\nParser Mock Tests Finished. Failed: ${failed}`);
if (failed > 0) process.exit(1);
