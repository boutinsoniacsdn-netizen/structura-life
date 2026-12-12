-- =====================================================
-- STRUCTURA LIFE
-- Recurrence Date Engine Verification
-- =====================================================

WITH test_cases AS (

    SELECT *
    FROM (
        VALUES

        -- DAILY

        (
            '01 - Daily recurrence',
            DATE '2026-12-02',
            DATE '2026-12-01',
            'daily', 1,
            ARRAY[]::smallint[],
            ARRAY[]::smallint[],
            ARRAY[]::smallint[],
            true
        ),

        (
            '02 - Every two days - matching',
            DATE '2026-12-03',
            DATE '2026-12-01',
            'daily', 2,
            '{}', '{}', '{}',
            true
        ),

        (
            '03 - Every two days - excluded',
            DATE '2026-12-02',
            DATE '2026-12-01',
            'daily', 2,
            '{}', '{}', '{}',
            false
        ),

        -- WEEKLY

        (
            '04 - Weekly recurrence',
            DATE '2026-12-08',
            DATE '2026-12-01',
            'weekly', 1,
            '{}', '{}', '{}',
            true
        ),

        (
            '05 - Laundry Tuesday',
            DATE '2026-12-08',
            DATE '2026-12-01',
            'weekly', 1,
            ARRAY[2,5,7]::smallint[],
            '{}', '{}',
            true
        ),

        (
            '06 - Laundry Friday',
            DATE '2026-12-11',
            DATE '2026-12-01',
            'weekly', 1,
            ARRAY[2,5,7]::smallint[],
            '{}', '{}',
            true
        ),

        (
            '07 - Laundry Sunday',
            DATE '2026-12-13',
            DATE '2026-12-01',
            'weekly', 1,
            ARRAY[2,5,7]::smallint[],
            '{}', '{}',
            true
        ),

        (
            '08 - Laundry excluded Wednesday',
            DATE '2026-12-09',
            DATE '2026-12-01',
            'weekly', 1,
            ARRAY[2,5,7]::smallint[],
            '{}', '{}',
            false
        ),

        (
            '09 - Biweekly matching',
            DATE '2026-12-15',
            DATE '2026-12-01',
            'weekly', 2,
            '{}', '{}', '{}',
            true
        ),

        (
            '10 - Biweekly excluded',
            DATE '2026-12-08',
            DATE '2026-12-01',
            'weekly', 2,
            '{}', '{}', '{}',
            false
        ),

        -- MONTHLY

        (
            '11 - Monthly recurrence',
            DATE '2027-01-15',
            DATE '2026-12-15',
            'monthly', 1,
            '{}', '{}', '{}',
            true
        ),

        (
            '12 - Multiple monthly dates',
            DATE '2027-01-25',
            DATE '2026-12-01',
            'monthly', 1,
            '{}',
            ARRAY[5,15,25]::smallint[],
            '{}',
            true
        ),

        (
            '13 - Monthly date excluded',
            DATE '2027-01-20',
            DATE '2026-12-01',
            'monthly', 1,
            '{}',
            ARRAY[5,15,25]::smallint[],
            '{}',
            false
        ),

        (
            '14 - Quarterly recurrence',
            DATE '2027-03-15',
            DATE '2026-12-15',
            'monthly', 3,
            '{}', '{}', '{}',
            true
        ),

        (
            '15 - Quarterly excluded',
            DATE '2027-02-15',
            DATE '2026-12-15',
            'monthly', 3,
            '{}', '{}', '{}',
            false
        ),

        (
            '16 - Semiannual recurrence',
            DATE '2027-06-15',
            DATE '2026-12-15',
            'monthly', 6,
            '{}', '{}', '{}',
            true
        ),

        -- YEARLY

        (
            '17 - Annual recurrence',
            DATE '2027-12-25',
            DATE '2026-12-25',
            'yearly', 1,
            '{}', '{}', '{}',
            true
        ),

        (
            '18 - Every two years',
            DATE '2028-12-25',
            DATE '2026-12-25',
            'yearly', 2,
            '{}', '{}', '{}',
            true
        ),

        (
            '19 - Every two years excluded',
            DATE '2027-12-25',
            DATE '2026-12-25',
            'yearly', 2,
            '{}', '{}', '{}',
            false
        ),

        (
            '20 - Multiple annual months',
            DATE '2027-09-15',
            DATE '2026-03-15',
            'yearly', 1,
            '{}',
            ARRAY[15]::smallint[],
            ARRAY[3,6,9,12]::smallint[],
            true
        ),

        -- MONTH FILTERS

        (
            '21 - Allowed month',
            DATE '2027-04-10',
            DATE '2027-01-01',
            'daily', 1,
            '{}', '{}',
            ARRAY[3,4,5]::smallint[],
            true
        ),

        (
            '22 - Excluded month',
            DATE '2027-07-10',
            DATE '2027-01-01',
            'daily', 1,
            '{}', '{}',
            ARRAY[3,4,5]::smallint[],
            false
        ),

        -- EDGE CASES

        (
            '23 - Before recurrence start',
            DATE '2026-11-30',
            DATE '2026-12-01',
            'daily', 1,
            '{}', '{}', '{}',
            false
        ),

        (
            '24 - Invalid interval',
            DATE '2026-12-01',
            DATE '2026-12-01',
            'daily', 0,
            '{}', '{}', '{}',
            false
        ),

        (
            '25 - Invalid frequency',
            DATE '2026-12-01',
            DATE '2026-12-01',
            'invalid', 1,
            '{}', '{}', '{}',
            false
        ),

        (
            '26 - Leap year',
            DATE '2028-02-29',
            DATE '2024-02-29',
            'yearly', 1,
            '{}', '{}', '{}',
            true
        ),

        (
            '27 - Non-leap year',
            DATE '2027-02-28',
            DATE '2024-02-29',
            'yearly', 1,
            '{}', '{}', '{}',
            false
        ),

        (
            '28 - Monthly 31st - shorter month',
            DATE '2027-02-28',
            DATE '2027-01-31',
            'monthly', 1,
            '{}', '{}', '{}',
            false
        )

    ) AS cases (
        test_name,
        test_date,
        start_date,
        frequency,
        interval_value,
        weekdays,
        month_days,
        months,
        expected
    )

),

results AS (

    SELECT
        test_name,
        test_date,
        frequency,
        expected,

        public.recurrence_date_matches(
            test_date,
            start_date,
            frequency,
            interval_value,
            weekdays,
            month_days,
            months
        ) AS actual

    FROM test_cases

)

SELECT
    test_name,
    test_date,
    frequency,
    expected,
    actual,

    CASE
        WHEN actual IS NOT DISTINCT FROM expected
            THEN 'PASS'
        ELSE 'FAIL'
    END AS result

FROM results
ORDER BY test_name;
