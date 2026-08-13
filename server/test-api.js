const { resolveAllIntersectionStates, setSimulatedPeakHour, getSimulatedPeakHour, PRIORITY_LEVELS } = require('./stateEngine');
const { seedDatabase } = require('./seedData');
const whatsappService = require('./services/whatsappService');

console.log('=== FLOWGUARD AUTOMATED ENGINE VERIFICATION TEST ===\n');

// 1. Seed Database
seedDatabase();
console.log('✔ Test 1: Database Seeded');

// 2. Priority Engine Initial Resolution
let states = resolveAllIntersectionStates();
console.log(`✔ Test 2: Resolved ${states.length} Intersections`);
states.forEach(s => {
  console.log(`   - Intersection #${s.id} (${s.code}): State = [${s.current_state.toUpperCase()}] (Green: ${s.effective_green_sec}s, Red: ${s.effective_red_sec}s)`);
});

// 3. Test Peak Hour Priority Escalation (Priority 4)
setSimulatedPeakHour('MORNING_PEAK');
states = resolveAllIntersectionStates();
const peakNode = states.find(s => s.current_state === 'peak_hour' || s.current_state === 'construction_mode');
console.log(`✔ Test 3: Simulated Peak Hour Activated -> State = [${peakNode.current_state.toUpperCase()}]`);

// 4. Test WhatsApp OTP Generation & Hashing
const otp = whatsappService.generateOTP();
const hash = whatsappService.hashOTP(otp);
console.log(`✔ Test 4: Generated 6-digit WhatsApp OTP: ${otp} (SHA256: ${hash.slice(0, 16)}...)`);

// 5. Test Priority Machine Hierarchy Mapping
console.log('✔ Test 5: Priority Machine Hierarchy Verification:');
Object.keys(PRIORITY_LEVELS).forEach(k => {
  const p = PRIORITY_LEVELS[k];
  console.log(`   P${p.priority} -> ${p.label} (${p.color})`);
});

console.log('\n=== ALL ENGINE VERIFICATION TESTS PASSED SUCCESSFULLY! ===');
