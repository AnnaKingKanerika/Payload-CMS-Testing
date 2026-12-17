import React from 'react'

/**
 * The guides of the "How to use …" popups (HelpGuide). One entry per topic; plain text for editors.
 * Links open the right admin screens.
 */
export const GUIDES: Record<string, { title: string; body: React.ReactNode }> = {
  forms: {
    title: 'How to use forms',
    body: (
      <>
        <section>
          <h3>
            <span>1</span> Build the form
          </h3>
          <p>
            <a href="/admin/collections/forms/create">Payload Form → Create a Form</a>
          </p>
          <ol>
            <li>
              <strong>Title</strong>: a name you will recognise (e.g. “Partner Enquiry”). It is shown in Submissions and in the emails.
            </li>
            <li>
              <strong>Fields</strong>: <em>Add Field</em> and pick a type: Text, Textarea, Email, Number, Select, Radio, Checkbox, Date, Country, State, or{' '}
              <em>Message</em> (a text paragraph between fields).
            </li>
            <li>
              For each field: <strong>Name</strong> = a short ID without spaces (e.g. <code>company</code>), unique in the form;{' '}
              <strong>Label</strong> = what visitors see; <strong>Width</strong> = 50 for two side by side, 100 for full width;{' '}
              <strong>Required</strong> if it must be filled.
            </li>
            <li>
              <strong>Submit Button Label</strong>, e.g. “Send enquiry”.
            </li>
            <li>
              <strong>After submitting</strong>: <em>Message</em> (a thank-you text in place of the form) or <em>Redirect</em> (to a page, post or URL).
            </li>
            <li>
              <strong>Emails</strong> (optional): emails for this form only, e.g. to a team or a confirmation to the visitor. Use answers with{' '}
              <code>{'{{fieldName}}'}</code>; <code>{'{{*:table}}'}</code> puts all answers in a table. Left empty: the standard notification of{' '}
              <a href="/admin/globals/email-settings">Settings → Email SMTP</a> is sent.
            </li>
            <li>
              <strong>Save</strong>.
            </li>
          </ol>
        </section>
        
        <section>
          <h3>
            <span>2</span> Put it on a page
          </h3>
          <ol>
            <li>Open the post or page where the form should appear.</li>
            <li>
              In the block library (<strong>+</strong>), choose <strong>Widgets → Form</strong> (or search “form”).
            </li>
            <li>In the block’s settings, choose your form. Optionally add a heading above it (e.g. “Talk to us”).</li>
            <li>Save / Publish. The form appears on the website in the site’s style. Later changes to the form update it everywhere it is used.</li>
          </ol>
        </section>
        
        <section>
          <h3>
            <span>3</span> Read the answers
          </h3>
          <ul>
            <li>
              <a href="/admin/collections/form-entries">Payload Form → Submissions</a>: every answer, with name, email, form, page and date. Open
              one for all fields and the campaign tracking (UTM / GCLID). Filter by form.
            </li>
            <li>
              Email notifications: recipients in <a href="/admin/globals/email-settings">Settings → Email SMTP</a> (once the mail server is
              connected).
            </li>
            <li>
              Export to CSV: the <strong>…</strong> menu at the top of the Submissions list.
            </li>
          </ul>
        </section>
        
        <section className="kc-help__note">
          <h3>Good to know</h3>
          <ul>
            <li>The Form block works in the post / page editor (also inside Reusable blocks), not in Page Sections or Reusable Containers.</li>
            <li>
              The site’s built-in forms (Get Started, Newsletter, downloads, webinars) are listed in All Forms too. Their look and fields come from
              their own templates: here you can add <strong>emails</strong> to them, but changing their fields does not change the website form.
            </li>
            <li>File uploads in forms are off.</li>
          </ul>
        </section>
      </>
    ),
  },
  redirects: {
    title: 'How to use redirects',
    body: (
      <>
        <section>
          <h3>
            <span>1</span> What a redirect does
          </h3>
          <p>
            It sends visitors and search engines from an <strong>Old URL</strong> (a page that moved or no longer exists) to a <strong>New URL</strong>,
            so old links, bookmarks and Google results keep working and keep their SEO value.
          </p>
        </section>

        <section>
          <h3>
            <span>2</span> Add a redirect
          </h3>
          <p>
            <a href="/admin/collections/redirects/create">Tools → Redirects → Create New</a>
          </p>
          <ol>
            <li>
              <strong>Old URL</strong>: the path only, e.g. <code>/old-page/</code> (not the full https://… address). Capitals and the last “/” do not
              matter.
            </li>
            <li>
              <strong>New URL</strong>: <em>Internal link</em> = choose a page or post (best: it follows that page if its URL changes later), or{' '}
              <em>Custom URL</em> = type an address, e.g. <code>/services/ai/</code> or a full link to another website.
            </li>
            <li>
              <strong>Redirect type</strong>: <em>301</em> = moved for good (normal choice, passes SEO value); <em>302</em> = temporary.
            </li>
            <li>
              <strong>Note</strong> (sidebar): why it exists, e.g. “Old campaign page”. Only for the team.
            </li>
            <li>
              <strong>Save</strong>. It works on the website straight away. The box at the top shows <em>Old URL → New URL</em>.
            </li>
          </ol>
        </section>

        <section>
          <h3>
            <span>3</span> Automatic redirects
          </h3>
          <ul>
            <li>
              When you change the URL of a <strong>published</strong> post or page (slug, category or parent) and save, a popup offers to add the
              redirect for you, from the old URL to the post itself.
            </li>
            <li>Redirects that pointed at the old URL are updated too, so visitors never go through two redirects.</li>
          </ul>
        </section>

        <section>
          <h3>
            <span>4</span> Regex redirects
          </h3>
          <p>
            Tick <strong>Regex</strong> in the sidebar (Match Type “Regex”) to send many URLs with one rule. The Old URL is a regular expression and the New URL can
            reuse the matched parts with <code>$1</code>, <code>$2</code>:
          </p>
          <ul>
            <li>
              <code>^/datasheet-page/(.+)$</code> → <code>/datasheets/$1</code> sends every old data sheet address to the new one.
            </li>
            <li>
              <code>[0-9]{'{2}'}</code> means “any two digits”, <code>(.+)</code> “anything”, <code>^</code> and <code>$</code> the start and end of the
              address.
            </li>
          </ul>
          <p>Regex rules are checked after the exact ones, in Pos order (lowest first). The Note says in plain words what each one does.</p>
        </section>

        <section className="kc-help__note">
          <h3>Good to know</h3>
          <ul>
            <li>
              <strong>A redirect wins over a page</strong> at the same address (as in WordPress): while a redirect exists for /old-page/, that page cannot
              be opened. Delete the redirect to show the page again.
            </li>
            <li>
              <strong>Pos</strong>: when several rules match the same URL, the lowest Pos is checked first and the first match wins (same Pos: the older
              rule). Exact rules always come before regex rules.
            </li>
            <li>
              <strong>Hits / Last Access</strong>: counted every time the website serves the redirect (rules copied from WordPress keep their WordPress
              count). Browsers remember a 301, so a person’s repeat visits are not counted again.
            </li>
            <li>Avoid chains (A → B → C): point A straight at C.</li>
            <li>
              Many redirects can be added or checked at once with <strong>Export Redirects</strong> / <strong>Import Redirects</strong> (CSV) at the top
              of the list.
            </li>
            <li>
              Moving redirects from WordPress: <strong>Import from WordPress</strong> takes the CSV exported by the Redirection plugin, shows what will
              be added, skipped (Old URL already redirected) or refused and why, then imports.
            </li>
            <li>
              <strong>404 Log</strong> lists addresses visitors opened that have no page, most visited first. <strong>Create redirect</strong> on a row
              opens a new redirect with that Old URL filled in.
            </li>
            <li>Changes are live on the website within about 30 seconds.</li>
          </ul>
        </section>
      </>
    ),
  },
}
