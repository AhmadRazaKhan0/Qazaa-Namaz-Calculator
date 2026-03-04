(function () {
    "use strict";

    // ---------- DOM elements ----------

    const yearsInput = document.getElementById('years');
    const monthsInput = document.getElementById('months');
    const daysInput = document.getElementById('days');
    const includeWitrCheck = document.getElementById('includeWitr');
    const dailyTargetInput = document.getElementById('dailyTarget');
    const alreadyPrayedInput = document.getElementById('alreadyPrayed');
    const totalPrayersSpan = document.getElementById('totalPrayers');
    const fajrSpan = document.getElementById('fajrCount');
    const dhuhrSpan = document.getElementById('dhuhrCount');
    const asrSpan = document.getElementById('asrCount');
    const maghribSpan = document.getElementById('maghribCount');
    const ishaSpan = document.getElementById('ishaCount');
    const witrSpan = document.getElementById('witrCount');
    const witrCard = document.getElementById('witrCard');
    const yearlyBreakdownSpan = document.getElementById('yearlyBreakdown');
    const completionEstimateSpan = document.getElementById('completionEstimate');
    const progressFill = document.getElementById('progressFill');
    const calculateBtn = document.getElementById('calculateBtn');
    const resetBtn = document.getElementById('resetBtn');
    const themeToggle = document.getElementById('themeToggle');
    const toastEl = document.getElementById('toast');

    // ---------- state ----------

    let toastTimeout = null;

    // ---------- helper: show toast ----------

    function showToast(message, duration = 3000) {
        if (toastTimeout) clearTimeout(toastTimeout);
        toastEl.textContent = message;
        toastEl.classList.add('show');
        toastTimeout = setTimeout(() => {
            toastEl.classList.remove('show');
        }, duration);
    }

    // ---------- validation & parse ----------

    function getSafeNumber(input, fallback = 0) {
        let val = parseInt(input.value, 10);
        return isNaN(val) || val < 0 ? fallback : val;
    }

    function validateInputs() {
        const years = getSafeNumber(yearsInput);
        const months = getSafeNumber(monthsInput);
        const days = getSafeNumber(daysInput);
        const daily = getSafeNumber(dailyTargetInput);
        const already = getSafeNumber(alreadyPrayedInput);
        if (years === 0 && months === 0 && days === 0) {
            showToast('⚠️ Enter at least one day/month/year', 2500);
        }
        return { years, months, days, daily, already };
    }

    // ---------- calculation core ----------

    function computeTotalDays(years, months, days) {
        return years * 365 + months * 30 + days;
    }

    function computeTotals(years, months, days, includeWitr) {
        const totalDays = computeTotalDays(years, months, days);
        const prayersPerDay = 5 + (includeWitr ? 1 : 0);
        const totalMissed = totalDays * prayersPerDay;
        const fajr = totalDays;
        const dhuhr = totalDays;
        const asr = totalDays;
        const maghrib = totalDays;
        const isha = totalDays;
        const witr = includeWitr ? totalDays : 0;
        return { totalDays, totalMissed, fajr, dhuhr, asr, maghrib, isha, witr };
    }

    // ---------- animated Calculator ----------

    function animateValue(element, start, end, duration = 600) {
        if (!element) return;
        const range = end - start;
        const startTime = performance.now();
        const update = (currentTime) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const current = Math.floor(start + range * progress);
            element.textContent = current.toLocaleString();
            if (progress < 1) {
                requestAnimationFrame(update);
            } else {
                element.textContent = end.toLocaleString(); // ensure final exact
            }
        };
        requestAnimationFrame(update);
    }

    // batch update all Calculators with animation (from previous values)

    let previousTotals = { total: 0, fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
    function updateUIWithAnimation(totals) {
        const prev = previousTotals;
        animateValue(totalPrayersSpan, prev.total, totals.totalMissed, 700);
        animateValue(fajrSpan, prev.fajr, totals.fajr, 600);
        animateValue(dhuhrSpan, prev.dhuhr, totals.dhuhr, 600);
        animateValue(asrSpan, prev.asr, totals.asr, 600);
        animateValue(maghribSpan, prev.maghrib, totals.maghrib, 600);
        animateValue(ishaSpan, prev.isha, totals.isha, 600);
        animateValue(witrSpan, prev.witr, totals.witr, 600);
        previousTotals = {
            total: totals.totalMissed,
            fajr: totals.fajr, dhuhr: totals.dhuhr, asr: totals.asr,
            maghrib: totals.maghrib, isha: totals.isha, witr: totals.witr
        };

        // yearly breakdown
        if (totals.totalDays > 0) {
            const perYear = (totals.totalMissed / (totals.totalDays / 365)).toFixed(0);
            yearlyBreakdownSpan.innerHTML = `📆 Yearly approx: <strong>${Number(perYear).toLocaleString()}</strong> prayers/year`;
        } else {
            yearlyBreakdownSpan.innerHTML = `📆 Yearly approx: —`;
        }

        // completion estimate & progress bar (based on already prayed)
        const already = getSafeNumber(alreadyPrayedInput);
        const dailyTarget = getSafeNumber(dailyTargetInput);
        const remaining = Math.max(0, totals.totalMissed - already);
        if (dailyTarget > 0) {
            const daysNeeded = Math.ceil(remaining / dailyTarget);
            completionEstimateSpan.innerHTML = `⏳ At ${dailyTarget}/day: ~<strong>${daysNeeded}</strong> days left`;
        } else {
            completionEstimateSpan.innerHTML = `⏳ set daily target >0`;
        }

        // progress percentage
        let percent = 0;
        if (totals.totalMissed > 0) {
            percent = Math.min(100, (already / totals.totalMissed) * 100);
        }
        progressFill.style.width = percent + '%';
    }

    // ---------- main calculate function ----------

    function calculateAndUpdate(triggeredByButton = false) {
        const years = getSafeNumber(yearsInput);
        const months = getSafeNumber(monthsInput);
        const days = getSafeNumber(daysInput);
        const includeWitr = includeWitrCheck.checked;

        // edge validation

        if (years < 0 || months < 0 || days < 0) {
            showToast('❗ Negative numbers not allowed', 2000);
            return;
        }

        const totals = computeTotals(years, months, days, includeWitr);

        // show/hide witr card

        witrCard.style.display = includeWitr ? 'block' : 'none';

        updateUIWithAnimation(totals);
    }

    // ---------- reset all fields ----------

    function resetAll() {
        yearsInput.value = 0;
        monthsInput.value = 0;
        daysInput.value = 0;
        includeWitrCheck.checked = true;
        dailyTargetInput.value = 5;
        alreadyPrayedInput.value = 0;
        witrCard.style.display = 'block';
        const totals = computeTotals(0, 0, 0, true);
        previousTotals = { total: 0, fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
        updateUIWithAnimation(totals);
        showToast('✨ All fields reset', 1500);
    }

    // ---------- loading animation on calculate button ----------

    function handleCalculateWithLoading() {
        if (calculateBtn.classList.contains('loading')) return;
        calculateBtn.classList.add('loading');

        // run calculation after a tiny delay to show loading

        setTimeout(() => {
            calculateAndUpdate(true);
            calculateBtn.classList.remove('loading');
        }, 200);
    }

    // ---------- debounce for real-time input ----------

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    const debouncedCalc = debounce(() => calculateAndUpdate(false), 400);

    // attach real-time events

    [yearsInput, monthsInput, daysInput, includeWitrCheck, dailyTargetInput, alreadyPrayedInput].forEach(el => {
        el.addEventListener('input', debouncedCalc);
    });

    // also on checkbox change

    includeWitrCheck.addEventListener('change', debouncedCalc);

    // ---------- theme toggle ----------

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark');
        const isDark = document.body.classList.contains('dark');
        themeToggle.innerHTML = isDark ? '☀️ Light mode' : '🌙 Dark mode';
    });

    // ---------- button events ----------

    calculateBtn.addEventListener('click', handleCalculateWithLoading);
    resetBtn.addEventListener('click', resetAll);

    // ---------- initial calculation ----------

    (function init() {

        // set initial values

        yearsInput.value = 0;
        monthsInput.value = 0;
        daysInput.value = 0;
        includeWitrCheck.checked = true;
        dailyTargetInput.value = 5;
        alreadyPrayedInput.value = 0;
        previousTotals = { total: 0, fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, witr: 0 };
        const totals = computeTotals(0, 0, 0, true);
        updateUIWithAnimation(totals);
        witrCard.style.display = 'block';
        if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
            document.body.classList.add('dark');
            themeToggle.innerHTML = '☀️ Light mode';
        } else {
            themeToggle.innerHTML = '🌙 Dark mode';
        }
    })();

    // extra validation: prevent negative paste

    document.querySelectorAll('input[type=number]').forEach(inp => {
        inp.addEventListener('keydown', (e) => {
            if (e.key === '-' || e.key === 'e') e.preventDefault();
        });
        inp.addEventListener('wheel', (e) => e.preventDefault()); // avoid accidental scroll
    });

})();