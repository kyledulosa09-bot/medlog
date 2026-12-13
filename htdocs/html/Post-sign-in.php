<?php
define('MEDLOG_ENTRY', true);
require dirname(__DIR__) . '/app.php';

try {
    $user = active_user();
} catch (Throwable $exception) {
    error_log('MEDLOG dashboard error: ' . $exception->getMessage());
    http_response_code(503);
    exit('The account service is unavailable.');
}
if (!$user) {
    redirect_to('../account.php');
}
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>MEDLOG | Dashboard</title>
    <link rel="stylesheet" href="../css/medlog.css">
    <link rel="stylesheet" href="../css/dashboard.css">
    <script src="../js/medlog-ui.js" defer></script>
</head>
<body class="site-page">
    <a class="skip-link" href="#main-content">Skip to content</a>
    <header class="site-header">
        <div class="site-container site-header-inner">
            <a class="brand" href="Post-sign-in.php">
                <!-- LOGO: Update assets/medlog-logo.jpg to replace the wordmark. -->
                <span class="brand-logo"><img src="../assets/medlog-logo.jpg" width="1920" height="1080" alt="MEDLOG dashboard"></span>
            </a>
            <button class="nav-toggle" type="button" aria-controls="site-navigation" aria-expanded="false" hidden>Menu</button>
            <nav id="site-navigation" class="site-nav" aria-label="Main navigation">
                <a href="Post-sign-in.php" aria-current="page">Dashboard</a>
                <a href="My%20Meds.html?v=2">My Meds</a>
                <a href="zcalendar.html">Calendar</a>
                <a class="button button-small button-outline" href="../account.php?view=profile">Patient profile</a>
            </nav>
        </div>
    </header>

    <main id="main-content" class="site-container dashboard" data-dashboard data-user-id="<?= (int) $user['id'] ?>">
        <section class="dashboard-intro" aria-labelledby="dashboard-title">
            <div>
                <p class="dashboard-date" data-current-date></p>
                <h1 id="dashboard-title">Your dashboard</h1>
                <p>Welcome, <?= escape_html($user['full_name']) ?>.</p>
            </div>
            <a class="button" href="Add-Medication.html"><span aria-hidden="true">+</span> Add medication</a>
        </section>

        <div class="dashboard-grid">
            <div class="dashboard-stack">
                <section class="panel week-panel" aria-labelledby="week-heading" data-week>
                    <div class="panel-heading">
                        <div>
                            <h2 id="week-heading">Week overview</h2>
                            <p data-week-label aria-live="polite"></p>
                        </div>
                        <a class="text-link" href="zcalendar.html">Open calendar <span aria-hidden="true">&rarr;</span></a>
                    </div>
                    <div class="week-controls" data-week-controls hidden>
                        <button type="button" class="icon-button" data-week-prev aria-label="Previous week">&larr;</button>
                        <div class="week-days" data-week-days></div>
                        <button type="button" class="icon-button" data-week-next aria-label="Next week">&rarr;</button>
                    </div>
                </section>

                <section class="panel" aria-labelledby="schedule-heading">
                    <div class="panel-heading">
                        <h2 id="schedule-heading">Medications</h2>
                        <a class="text-link" href="My%20Meds.html?v=2">Open My Meds <span aria-hidden="true">&rarr;</span></a>
                    </div>
                    <div class="dashboard-empty" data-med-empty>
                        <span class="feature-icon icon-medicine" aria-hidden="true"></span>
                        <strong>No medications on this dashboard</strong>
                        <a href="Add-Medication.html">Open the medication setup</a>
                    </div>
                    <ul class="dashboard-medications" data-medications hidden></ul>
                </section>
            </div>

            <aside class="dashboard-stack" aria-label="Account and shortcuts">
                <section class="panel dashboard-profile">
                    <span class="feature-icon icon-person" aria-hidden="true"></span>
                    <h2>Patient profile</h2>
                    <p>Review contact details, health conditions, and allergies.</p>
                    <a class="text-link" href="../account.php?view=profile">Open profile <span aria-hidden="true">&rarr;</span></a>
                </section>
                <section class="panel dash-shortcuts" aria-labelledby="shortcut-heading">
                    <h2 id="shortcut-heading">Shortcuts</h2>
                    <ul>
                        <li><a href="stock.html">Medication stock <span aria-hidden="true">&rarr;</span></a></li>
                        <li><a href="summary.html">Weekly report <span aria-hidden="true">&rarr;</span></a></li>
                        <li id="user-guide"><a href="../index.html#userManual">User guide <span aria-hidden="true">&rarr;</span></a></li>
                        <li id="about-footer"><a href="../index.html#About">About MEDLOG <span aria-hidden="true">&rarr;</span></a></li>
                    </ul>
                </section>
            </aside>
        </div>
    </main>
    <script src="../js/Daily-Checklist.js" defer></script>
</body>
</html>
