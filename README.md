# MEDLOG deployment

The website root is htdocs. Upload its contents, keeping the html, js, css and assets directories intact. Preserve the live config.php. Never publish database credentials or backups. For local testing copy config.example.php to htdocs/config.php and leave the host empty. For a new hosted installation configure the MySQL connection privately.

# MEDLOG Web

## Run on this Windows laptop

Open PowerShell inside the extracted `medlog_web` folder and run:

```powershell
& 'C:\xampp\php\php.exe' -S 127.0.0.1:8000 -t htdocs
```

Open [MEDLOG on localhost](http://127.0.0.1:8000/). Leave the terminal running. The first registration creates a local SQLite database next to the `htdocs` folder. Keep sample accounts and sample patient information in the class demo.

Create an account and save the recovery code shown on screen. Sign in using your email or username. To try a reset, open **Forgot your password?**, enter your email or username and the saved recovery code, and choose a new password. The next screen shows a replacement code. If you lose your code, this demo has no email service for recovery.

## Set up InfinityFree

1. In the hosting account, create a database under **MySQL Databases**.
2. Put that page's database host, database name, database username, and current database password in the local copy of `htdocs/config.php`. Keep the edited copy private.
3. Upload the **contents** of the included `htdocs` folder into your domain's `htdocs` folder, with `index.html` at the web root. Confirm any replacement of an existing site yourself. Keep the local SQLite database outside the upload.
4. Open your site's HTTPS address and test registration, sign-in, and recovery with a sample account. The app creates its own tables in the configured database.

InfinityFree references: [PHP, MySQL and SSL](https://www.infinityfree.com/), [uploading into htdocs](https://forum.infinityfree.com/t/how-do-i-upload-the-files-for-the-website/77693), and [email limitations](https://forum.infinityfree.com/t/emails-from-my-website-arent-working/49242/1).

## Source review

The download contained a second identical project folder. This copy uses one set of files.

| Original files | What the web copy does |
| --- | --- |
| `index.html` | Opens at the web root. Sign-in and registration links lead to the account page. |
| `login.html`, `register.html` | Both referenced a missing script. Their forms now use `account.php` with server-side validation, hashed passwords, and PHP sessions. |
| `find_account.html`, `reset_pass.html` | The original forms were separate and unconnected. Recovery now checks an email or username and a one-time recovery code before permitting a password update. |
| `create_acc.html` | The patient profile is now a view in `account.php`. Its text fields save for the signed-in account. The original photo control was a placeholder and this copy has no photo upload. |
| `Post-sign-in.html`, `zAccount.html` | The dashboard is now a PHP page protected by sign-in. The separate account mockup links to the working profile editor and the dashboard's Account link opens it directly. |
| `My Meds.html`, `Add-Medication.html`, `step-2.html`, `step-3.html`, `step-4.html`, `everyxhours.html`, `step-5.html`, `step-6.html` | Fixed the filename case and frequency branch links. The old medication wizard is a prototype. Its fields do not flow into a persisted medication entry on Save. |
| `tSetStartDate.html`, `Ttreatment.html`, `uadd-instructions.html`, `unote.html`, `upload-image.html` | Fixed the treatment and instructions back links. Date and image selection are prototype screens. The original food and image buttons reference unfinished JavaScript handlers. |
| `stock.html` | Fixed the stylesheet and JavaScript paths. The stock dialog opens and closes, while refill and stock persistence are still placeholders. |
| `zcalendar.html`, `summary.html` | These are separate calendar and weekly report layouts. The dashboard links to each one. Their medication history is placeholder content. |
| `manual.html`, `userguidepopuup.html` | Retained as standalone guide mockups. The live guide link points to the homepage's user manual. |
| `ginagaya lang si vi.html` | Empty and omitted from this copy. |

Only the account flow and access to its dashboard are implemented here. The other screens are class prototype layouts and should be used with sample data.
