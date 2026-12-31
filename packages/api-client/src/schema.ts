/**
 * Generated from contract/openapi.json by `pnpm --filter @knotum/api-client generate`; never edit it.
 * contract/source.json names the API release it came from.
 */

export interface paths {
    "/": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Root */
        get: operations["system_root"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/clients": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Read Application Clients
         * @description List application clients ordered by `client_id`.
         */
        get: operations["auth_read_application_clients"];
        put?: never;
        /** Create Application Client Endpoint */
        post: operations["auth_create_application_client"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/clients/{client_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Read Application Client */
        get: operations["auth_read_application_client"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Update Application Client Endpoint */
        patch: operations["auth_update_application_client"];
        trace?: never;
    };
    "/api/v1/auth/clients/{client_id}/scopes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Grant Application Client Scopes Endpoint */
        post: operations["auth_grant_application_client_scopes"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/clients/{client_id}/scopes/{mode}/{scope_key}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Revoke Application Client Scope Endpoint */
        delete: operations["auth_revoke_application_client_scope"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/clients/{client_id}/secrets": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Create Application Client Secret Endpoint */
        post: operations["auth_create_application_client_secret"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/clients/{client_id}/secrets/{secret_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /** Revoke Application Client Secret Endpoint */
        delete: operations["auth_revoke_application_client_secret"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/discord-links": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Discord Links
         * @description List Discord links ordered by Discord user ID, unlinked ones included: a change feed (ADR 0009).
         */
        get: operations["auth_list_discord_links"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/discord-links/redeem": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Redeem Discord Link Code
         * @description Link the Discord user who sent a one-time link code to the party of the code's account; spends the code.
         *
         *     The bot's route: `auth:users:exchange` in `application` mode, and a person's token is refused whatever it
         *     carries. Send the Discord user who typed the code, never an ID from a command option. An unknown, used,
         *     invalidated or expired code, and one whose account is disabled or gone, answer one and the same body. A Discord
         *     user linked to another party is refused, and the code stays live.
         */
        post: operations["auth_redeem_discord_link_code"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/discord-links/{discord_user_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Discord Link
         * @description Read the link of one Discord user, active or not.
         */
        get: operations["auth_get_discord_link"];
        /**
         * Link Discord Account
         * @description Let a Discord user speak for a person party. Idempotent.
         *
         *     An unlinked Discord user is linked again, or moved when it named another party; one linked to another party
         *     is refused - unlink it there first.
         */
        put: operations["auth_link_discord_account"];
        post?: never;
        /**
         * Unlink Discord Account
         * @description Unlink a Discord user; the row stays, inactive, in the feed. Unlinking an unlinked one changes nothing.
         */
        delete: operations["auth_unlink_discord_account"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Me
         * @description Report what the calling token carries. Answers from the token alone, without asking the database.
         */
        get: operations["auth_get_me"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me/password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Change My Password
         * @description Change the caller's password; it needs the current one and a token from a password login.
         *
         *     A wrong current password counts toward the lock of the password login, and while it is locked the current
         *     password is refused even when right - the same `invalid_current_password` for both. A change ends every other
         *     session of the account and its unused invitation and reset tokens; the caller's session stays. An access token
         *     whose session has ended is a `401`, even before it expires.
         */
        post: operations["auth_change_my_password"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List My Sessions
         * @description List the caller's live sessions - every login of their account that has not ended - oldest first.
         *
         *     An access token whose session has ended is a `401`, even before it expires.
         */
        get: operations["auth_list_my_sessions"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me/sessions/{session_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Revoke My Session
         * @description End one of the caller's live sessions, the current one included, so its refresh token stops working.
         *
         *     Its access tokens are refused here at once - a `401` on every route of the caller's password and sessions - and
         *     live out their short lifetime elsewhere. A session of another person answers like an unknown one.
         */
        delete: operations["auth_revoke_my_session"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/password/redeem": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Redeem Password
         * @description Set a password with an invitation or a password-reset token.
         *
         *     An unknown, used, invalidated or expired token answers one and the same body. Redeeming a reset revokes
         *     every session of the account; the account's status does not change.
         */
        post: operations["auth_redeem_password"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/revoke": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Revoke Refresh Token
         * @description Log a person out: end the session a refresh token belongs to.
         *
         *     Only a session this client opened is ended. The answer is the same whether a session was found or not, so
         *     the route tells nothing about a token. Access tokens already issued stay valid until they expire.
         */
        post: operations["auth_revoke_refresh_token"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/token": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create Token
         * @description Issue an access token.
         *
         *     The client authenticates for every grant, with HTTP Basic or `client_id` / `client_secret` in the form.
         *     `client_credentials` issues a token of the client's own. `password` logs a person in and opens a session;
         *     `refresh_token` renews it and replaces its refresh token. Both need `auth:users:login` granted to the client
         *     in `application` mode. Every failure of the person's credentials or refresh token is the same
         *     `invalid_grant`.
         *
         *     `urn:knotum:params:oauth:grant-type:discord-user` exchanges the Discord user in `discord_user_id` - the one
         *     who sent a command, never one named in it - for a token of the person party it is actively linked to. It needs
         *     `auth:users:exchange` granted to the client in `application` mode. The token carries `amr: ["discord"]` and at
         *     most `crm:read`, `crm:read:own` and `crm:write`, within the client's `delegated` grants and the person's roles.
         *     No refresh token and no session: exchange again when it expires. No active link, no account and a disabled
         *     account are the same `invalid_grant`. Swagger UI's Authorize dialog cannot use this grant; try it with curl.
         */
        post: operations["auth_create_token"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Users
         * @description List user accounts, oldest first.
         */
        get: operations["auth_list_users"];
        put?: never;
        /**
         * Create User
         * @description Create an `active` account for a person party.
         *
         *     The response carries no token: set up the password login with `POST /users/{user_id}/invitation`.
         */
        post: operations["auth_create_user"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get User
         * @description Read a single user account with its stored and derived roles.
         */
        get: operations["auth_get_user"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update User
         * @description Change a user account; only the fields that are sent change.
         *
         *     Disabling revokes every session right away; the access tokens already handed out live out their short lifetime.
         */
        patch: operations["auth_update_user"];
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}/discord-link-code": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Issue Discord Link Code
         * @description Issue a one-time code that links the person's Discord account to their party; they redeem it in the bot.
         *
         *     Needs an `active` account; no e-mail address or password. Earlier unused codes stop working. The bot redeems the
         *     code at `POST /discord-links/redeem` for the Discord user who sent it.
         */
        post: operations["auth_issue_discord_link_code"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}/invitation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Issue Invitation
         * @description Issue an invitation that sets up the password login; the person redeems it at `POST /password/redeem`.
         *
         *     Needs an e-mail address and no password yet. Earlier unused invitations stop working.
         */
        post: operations["auth_issue_invitation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}/password-reset": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Issue Password Reset
         * @description Issue a password reset, redeemed at `POST /password/redeem`.
         *
         *     Needs a password. Earlier unused resets stop working; nothing else changes until the token is redeemed.
         */
        post: operations["auth_issue_password_reset"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}/roles/{role}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Add User Role
         * @description Give the account a stored role. Idempotent: a role it already holds changes nothing.
         */
        put: operations["auth_add_user_role"];
        post?: never;
        /**
         * Remove User Role
         * @description Take a stored role away.
         */
        delete: operations["auth_remove_user_role"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/users/{user_id}/sessions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Revoke User Sessions
         * @description Revoke every live session of the account, so none of its refresh tokens works any more.
         */
        delete: operations["auth_revoke_user_sessions"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/billable-lessons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Billable Lessons
         * @description List the open lessons by start - billable, ended and not charged yet - each once, with its stored payer and
         *     its name, its route (`invoice`, `manual` for a payer billed by hand, or `prepaid` inside the window of the payer's
         *     open credit account) and its price as the invoice preview would freeze it now. A lesson leaves the list when it is
         *     charged. Calls no sevDesk.
         *
         *     `lesson_id`, repeated, reads the rows of a block: the open lessons among the ids, also of a block without a
         *     payer; more than 100 ids are a `422`.
         */
        get: operations["billing_list_billable_lessons"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/billable-payers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Payer Blocks
         * @description List the open lessons as blocks, one per payer and route - one block is one invoice - ordered by the block's
         *     oldest lesson. A lesson without a stored payer forms a block of its own under its student.
         *
         *     Each block carries its lessons' ids and total, its next lesson, its deferral and its state: `ready`, `deferred`
         *     or `blocked`, with the invoice preview's blockers and warnings that need no sevDesk read. Calls no sevDesk.
         */
        get: operations["billing_list_payer_blocks"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/billable-payers/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Payer Block Summary
         * @description The numbers above the blocks: the `ready` blocks and their total, the `deferred` blocks and their total, the
         *     `blocked` blocks, and the lessons not confirmed yet. Calls no sevDesk.
         */
        get: operations["billing_get_payer_block_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/aliases": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Calendar Aliases
         * @description List the calendar aliases by their normalised name.
         */
        get: operations["billing_list_calendar_aliases"];
        put?: never;
        /**
         * Create Calendar Alias
         * @description Map a name as written in the lesson calendar to a student. It wins over matching by the students' names.
         *
         *     The name is stored normalised; a name that normalises like a stored one is `calendar_alias_already_exists`.
         */
        post: operations["billing_create_calendar_alias"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/aliases/{alias_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete Calendar Alias
         * @description Remove a calendar alias; the name is then matched by the students' names again.
         */
        delete: operations["billing_delete_calendar_alias"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Calendar Events
         * @description List the occurrences that wait for an assignment or are flagged `changed`, by start.
         */
        get: operations["billing_list_calendar_events"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/events/{event_id}/assign": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Assign Calendar Event
         * @description Create the lesson of an occurrence without one - `cancelled` for a cancelled occurrence - and optionally store
         *     its name as the student's alias. The lesson starts at the occurrence's start: one off the whole minute cannot be
         *     assigned. The `Location` header points to the lesson.
         */
        post: operations["billing_assign_calendar_event"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/events/{event_id}/dismiss": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Dismiss Calendar Event
         * @description Take an occurrence off the list. Without a lesson it waits for no assignment and is not proposed again. With
         *     one, the occurrence as last seen is acknowledged: a "no lesson" answer of the rules and a change already seen stay
         *     quiet until it changes again. A title naming another student or subject is never acknowledged - the next import
         *     flags it again. Idempotent.
         */
        post: operations["billing_dismiss_calendar_event"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/calendar/import": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Import Calendar
         * @description Import the lesson calendar for a range of Berlin days: the calendar proposes, a person confirms.
         *
         *     A new occurrence becomes a `planned` lesson, a `cancelled` one for a late cancellation, or none: a phone call, an
         *     all-day entry or a first meeting is kept with its reason and not listed; any other occurrence without a lesson
         *     waits for an assignment. An untouched lesson - `planned`, no note, no own rate, at the start and length of its
         *     occurrence as last seen, which was not cancelled -
         *     goes when its occurrence vanishes before the lesson starts, and follows a moved, resized
         *     or cancelled appointment only while the title rules still give this student and this subject. Otherwise the lesson
         *     never changes and its occurrence is flagged `changed`; a vanished one is flagged `vanished` too, and only marked
         *     `vanished` for a `not_held` lesson. Only the import that first misses an appointment removes its lesson. Importing
         *     an unchanged range again changes nothing. Answers with counts only; a calendar that cannot be read is
         *     `calendar_unavailable`, and nothing is imported. A successful import counts as the calendar's last sync (`GET
         *     /sync-status`); a failing one changes nothing there - the import job runs by itself every 15 minutes and records an
         *     outage.
         */
        post: operations["billing_import_calendar"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Invoices
         * @description List the invoices of one view, newest first: by invoice date, then by when they were stored, then by id, so
         *     paging is stable. Each carries its kind, its payer's name, its lesson count - a top-up's minutes instead -, and its
         *     display state and open amount as of today in Berlin; the view selects by that same display state, so a view, its
         *     count in `GET /invoices/summary` and its items agree. Only the invoices the knotum API created are listed. Calls no
         *     sevDesk.
         */
        get: operations["billing_list_invoices"];
        put?: never;
        /**
         * Create Invoice
         * @description Create the sevDesk draft for the lessons of a preview, with that preview's fingerprint.
         *
         *     The preview is repeated: a blocker is `invoice_blocked`, a lesson charged meanwhile - by another create, say -
         *     `lesson_charged`, and a selection that would make another invoice now - a changed rate, duration, payer, part
         *     name or day - `preview_outdated`; none of them stores or sends anything. Then the invoice and one charge per lesson
         *     are stored as `pending` before `saveInvoice` is sent, exactly once. The answer is `201` with the invoice in the
         *     state the call proved: `created` - read back, `drift` set when a sum, gross or net, or the number of positions
         *     differs from what was sent, or they could not be read back to prove them equal -, `failed` when sevDesk rejected
         *     the draft or it was never sent (the lessons are open again), or `unknown` when the outcome is not proven (the
         *     lessons stay charged until a reconcile decides). In `dry_run` it answers `200` with the planned draft and the
         *     request it would have sent, and stores nothing. The `Location` header of a `201` points to the invoice.
         *
         *     A sevDesk read that fails before anything is stored is `sevdesk_unavailable`; a configuration that is refused -
         *     no token, the account not confirmed, no hour unit or contact person, the fake sevDesk on a database that is not
         *     local - `sevdesk_refused`.
         */
        post: operations["billing_create_invoice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Preview Invoice
         * @description Preview the invoice for lessons of one payer: the positions with their frozen rates, the texts, the dates, the
         *     total and a fingerprint - or every blocker at once, with no invoice. Warnings block nothing. Stores nothing.
         *
         *     Only a selection without a blocker reads sevDesk, for the parts' names. Lessons of more than one stored payer are
         *     `mixed_payers`; an id without a lesson `lesson_not_found`. A sevDesk read that fails, or answers what the preview
         *     cannot use - a linked part sevDesk does not list - is `sevdesk_unavailable`; a configuration that is refused
         *     - no token, the account not confirmed - is `sevdesk_refused`.
         */
        post: operations["billing_preview_invoice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/summary": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Invoice Summary
         * @description The invoice list at a glance: the number of invoices in each view - each the `total` of `GET /invoices` with
         *     that `view` -, the open sum over the view `open` with a part payment counted by what is left, when the invoice
         *     refresh last succeeded, and whether the knotum API sends invoices. As of today in Berlin; calls no sevDesk.
         */
        get: operations["billing_get_invoice_summary"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Invoice
         * @description One invoice as listed, with its positions - every charge by the lesson's start, voided ones included, each naming
         *     its student; a top-up's positions per child and subject, in the order they were sent - and a history derived from
         *     stored columns only: created, sent, partly paid, paid, overdue, cancelled or discarded. Calls no sevDesk.
         */
        get: operations["billing_get_invoice"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}/accept-sevdesk-amount": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Accept Sevdesk Amount
         * @description Accept the sum sevDesk shows for an issued top-up as its credit: the answer to `sevdesk_amount_differs`.
         *
         *     Reads the top-up from sevDesk first - the invoice and its positions, as a refresh does, without holding any lock
         *     while sevDesk answers - and stores what it read. Then, if the gross sum read differs from the active credit, the
         *     credit is voided (the row stays) and one with the sum read is posted, in one transaction; the same sum changes
         *     nothing. Afterwards the top-up carries neither `drift` nor `sevdesk_amount_differs` and leaves `attention`. Two
         *     calls at once leave one active credit. Only reads sevDesk: up to three requests.
         *
         *     An invoice that is no issued top-up, or one sevDesk does not know, reports cancelled (settle it with
         *     `mark-cancelled`) or no longer reports issued, is `invoice_state`, and so is a sum of 0 or below, and a read that
         *     another one stored meanwhile contradicts: refresh and try again. A closed account, which stays at balance 0, is
         *     `prepaid_account_closed`; a read that fails or does not parse is `sevdesk_unavailable`, a refused configuration
         *     `sevdesk_refused`. Each changes nothing.
         */
        post: operations["billing_accept_sevdesk_amount"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}/discard": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Discard Invoice
         * @description Record that a draft was deleted in sevDesk: `discarded`, and its lessons are open again.
         *
         *     Only after sevDesk answers that the draft does not exist. A draft that still exists, and any invoice that is no
         *     draft - an issued one, whatever sevDesk says - are `invoice_state`; a sevDesk read that fails is
         *     `sevdesk_unavailable`. Neither changes a charge.
         */
        post: operations["billing_discard_invoice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}/mark-cancelled": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Mark Invoice Cancelled
         * @description Record that an issued invoice was cancelled in sevDesk (Storno): `cancelled`, and its lessons are open again.
         *
         *     Only when the invoices of the sevDesk contact frozen on the invoice, read whole, hold exactly one cancellation
         *     (`SR`) that names the invoice as its origin and whose gross sum (`sumGross`) is the invoice's gross sum negated, to
         *     the cent; the net sums are not compared. A partial cancellation, none, and an invoice that is not issued are
         *     `invoice_state`; a sevDesk read that fails or lists less than it counts is `sevdesk_unavailable`. Neither changes a
         *     charge. This is the one way an issued invoice's charges change. A cancelled top-up's credit is voided; on a closed
         *     account, which stays at balance 0, that is `prepaid_account_closed` and changes nothing.
         */
        post: operations["billing_mark_invoice_cancelled"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}/reconcile": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Reconcile Invoice
         * @description Resolve a `pending` or `unknown` invoice: is its draft in sevDesk?
         *
         *     Reads every invoice of the sevDesk contact frozen on the invoice - not the payer's contact now - and looks for
         *     invoices of type `RE` sevDesk created at most five minutes before the invoice was stored that no other invoice
         *     names. Exactly one whose gross and net sums and positions (quantity, price, description) equal the invoice's makes
         *     it `created`; none at all makes it `failed` and opens its lessons again; several, or invoices that differ, leave it
         *     as it is, and the answer lists them as `candidates` to compare in sevDesk. An invoice written by hand for the
         *     contact in the meantime is a candidate too and may keep this one undecided: reconcile first, then write by hand.
         *     A `pending` invoice stored less than three minutes ago (its create may still be running) and an `unknown` one stored
         *     less than 15 minutes ago (sevDesk may still be saving its draft) are `invoice_reconcile_too_early`: try later. Any
         *     other state is `invoice_state`. A sevDesk read that fails or lists less than it counts is `sevdesk_unavailable`
         *     and changes nothing.
         */
        post: operations["billing_reconcile_invoice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/invoices/{invoice_id}/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Refresh Invoice
         * @description Read a draft or an issued invoice from sevDesk: its status, number, positions, sums and payment state.
         *
         *     A draft sevDesk reports issued (status 200 or more) becomes `issued`. What sevDesk reports paid, its gross sum,
         *     the day it was paid, the due day and when it was sent are stored, and the display state follows from them.
         *     `drift` is set when a sum, gross or net, or the positions differ from what was sent, and `differences` names which;
         *     it is cleared when they agree again. An invoice sevDesk does not know - a draft deleted there, which `discard` then
         *     records - is flagged `sevdesk_missing` and keeps everything else as last read, with empty `differences`; the next
         *     successful read clears the flag. A refresh never changes a lesson's charge, and the scheduled refresh does exactly
         *     the same once a day.
         *
         *     The refresh that first reads a top-up issued posts its credit: one entry on its account with sevDesk's gross sum and
         *     invoice date. A later refresh posts nothing. No credit is posted for a sum of 0 or below, for a top-up sevDesk
         *     reports cancelled (status 1000 with nothing paid) or on a closed account. An issued top-up's `drift` stays `false`,
         *     whatever its positions: `sevdesk_amount_differs` shows when sevDesk's sum and the credit differ or a credit is
         *     missing. An invoice without a sevDesk draft is `invoice_state`; a sevDesk read that fails is `sevdesk_unavailable`
         *     and stores nothing, and so is an issued invoice's read that lacks the invoice date, the gross sum or the paid
         *     amount, or reports a paid amount below 0 or a payment term that is no whole number of days; a draft's such read
         *     stores no payment state and answers as usual.
         */
        post: operations["billing_refresh_invoice"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/lessons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Lessons
         * @description List lessons by start, each priced at the time of the request. `from` and `to` are days in `Europe/Berlin`,
         *     both included.
         */
        get: operations["billing_list_lessons"];
        put?: never;
        /**
         * Create Lesson
         * @description Add a lesson by hand. It starts `planned` - tick it with `PATCH` - or, with `status` `held`, ticked at once:
         *     a ticked lesson that routes to `prepaid` is charged to its payer's credit account. A lesson can be `held` only
         *     from 30 minutes before its start: one that starts later is `lesson_not_started`. The `Location` header points to
         *     it.
         */
        post: operations["billing_create_lesson"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/lessons/quote": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Quote Lesson
         * @description What a lesson would have, were it added now: its rate with its source, its amount, the payer as the CRM
         *     resolves it now, its route - through the rules of the lesson reads and the invoice preview - and whether it could
         *     be `held` now. Stores nothing and calls no sevDesk. The amount is shown, never sent back: an own rate is the only
         *     override.
         *
         *     With `lesson_id` it answers what `PATCH /lessons/{lesson_id}` with the same values would leave that lesson at: a
         *     lesson charged to a credit account keeps the charge's rate for new minutes and takes the rate valid now for a new
         *     student, day or own rate. A change the `PATCH` would refuse is refused alike: `lesson_charged` for a lesson charged
         *     on an invoice, `prepaid_account_closed` for one charged on a closed credit account; without a change such a lesson
         *     answers the price frozen on its charge. Two refusals are the `PATCH`'s alone, and the quote answers a price: a start
         *     at which the student already has a lesson (`lesson_already_exists`), and a `held` lesson that starts more than 30
         *     minutes ahead (`lesson_not_started`), which `holdable` `false` shows.
         */
        post: operations["billing_quote_lesson"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/lessons/{lesson_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Lesson
         * @description Read a lesson, with the price, the route and the active charge it has at the time of the request.
         */
        get: operations["billing_get_lesson"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update Lesson
         * @description Change a lesson: tick it (`status: held`), switch `billable`, or correct its data.
         *
         *     Only the fields that are sent change; an empty body changes nothing. A `status` other than `planned`, or a
         *     `billable`, confirms the lesson even when unchanged; `planned` takes the confirmation back. A lesson charged on an
         *     invoice cannot be changed until its invoice is discarded or cancelled.
         *
         *     A lesson can be `held` only from 30 minutes before its start: a change that leaves it `held` with a later start -
         *     the tick, a move ahead, any other change of such a lesson - is `lesson_not_started`. Setting `planned`,
         *     `cancelled` or `not_held`, and the cancellation route, are never refused for the time.
         *
         *     A billable lesson that routes to `prepaid` is charged to its payer's credit account, never refused for lack of
         *     credit, and its charge follows a correction: new minutes keep the charge's rate, a new student, day or own rate
         *     takes the rate valid now, and a lesson no longer billable or routed elsewhere has its charge voided. A charge on a
         *     closed credit account is frozen: a change that would void, rebook or re-rate it is `prepaid_account_closed`.
         */
        patch: operations["billing_update_lesson"];
        trace?: never;
    };
    "/api/v1/billing/lessons/{lesson_id}/cancellation": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Record Cancellation
         * @description Record a cancellation: who cancelled, when, through which channel and the reason given, with the status and
         *     `billable`, in one write. It confirms the lesson. `billable` is what is sent - a late cancellation or a no-show is
         *     never billable by itself, and a billable one that routes to `prepaid` is charged to the credit account like any
         *     lesson. Recording the same cancellation again changes nothing; setting the status through `PATCH` takes it back.
         *     A lesson charged on an invoice cannot be changed until its invoice is discarded or cancelled, and a change that
         *     would void, rebook or re-rate a charge on a closed credit account is `prepaid_account_closed`.
         *
         *     A `cancelled` lesson whose appointment is in the lesson calendar gets the category `Abgesagt` there, shortly
         *     after and keeping its other categories; no other cancellation writes to the calendar. Taking the cancellation
         *     back leaves the category, which is removed in Outlook. Until then the calendar import flags the lesson,
         *     set to `held` or to `planned`, and never cancels it again; dismissing the event acknowledges it.
         */
        put: operations["billing_record_cancellation"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/lessons/{lesson_id}/cancellation/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Preview Cancellation
         * @description What a cancellation would show before it is saved: the lesson's amount, `minutes_before` and the 24-hour
         *     suggestion. Stores nothing.
         */
        post: operations["billing_preview_cancellation"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/lessons/{lesson_id}/resolve-payer": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Resolve Lesson Payer
         * @description Resolve the payer of a billable lesson afresh and store it, replacing the payer it got when it became billable.
         *
         *     A lesson that is not billable has no payer and stays as it is. A lesson charged on an invoice keeps the payer it
         *     was billed to. A lesson charged to a credit account follows the new payer's route: charged to its account at the
         *     same rate, or its charge voided; a charge on a closed credit account is frozen, and a new payer is then
         *     `prepaid_account_closed`.
         */
        post: operations["billing_resolve_lesson_payer"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/parties/{party_id}/deferral": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Deferral
         * @description Defer the payer's block until a day, or move its deferral there. Idempotent.
         *
         *     `until` is a day in `Europe/Berlin` after today, else `deferral_not_after_today`. The block shows as `deferred`
         *     until the day before and is `ready` again on that day; a new open lesson of the payer joins it meanwhile. A
         *     deferral only groups: the invoice preview and the create ignore it. The deferral keeps the party from being
         *     deleted until it is deleted.
         */
        put: operations["billing_put_deferral"];
        post?: never;
        /**
         * Delete Deferral
         * @description Release the payer's block ("bill now"). Idempotent: a party without a deferral answers 204 too.
         */
        delete: operations["billing_delete_deferral"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/parties/{party_id}/manual-billing": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Manual Billing
         * @description Mark the party as a payer billed by hand: their lessons never reach a draft. Idempotent.
         *
         *     A payer with an open credit account is `prepaid_account_already_open`: its lessons are settled to the account.
         */
        put: operations["billing_put_manual_billing"];
        post?: never;
        /**
         * Delete Manual Billing
         * @description Unmark the party; its lessons are billed by invoice again. Idempotent: an unmarked party answers 204 too.
         */
        delete: operations["billing_delete_manual_billing"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/parties/{party_id}/sevdesk-contact": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Sevdesk Contact
         * @description Link the party to its sevDesk contact, the recipient of its invoices. Idempotent.
         *
         *     A party has one contact and a contact one party: another link is removed first.
         */
        put: operations["billing_put_sevdesk_contact"];
        post?: never;
        /**
         * Delete Sevdesk Contact
         * @description Remove the party's sevDesk contact link. Idempotent: a party without one answers 204 too.
         */
        delete: operations["billing_delete_sevdesk_contact"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/payment-requests/{invoice_number}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Payment Request
         * @description Read the payment state of one invoice from sevDesk: `open` with the amount left to pay, or `paid`, and whether
         *     PayPal is allowed. Writes nothing.
         *
         *     A number without a payable invoice - none, a draft, a cancellation, a cancelled original, another document such as
         *     a dunning letter - is `invoice_not_payable`, which never says which; a draft is ignored, also under the number of an
         *     issued invoice. A sevDesk that cannot be read, or answers anything else - several invoices under one number
         *     that are no draft, an unknown status - is `sevdesk_unavailable`; a configuration that is refused is
         *     `sevdesk_refused`.
         */
        get: operations["billing_get_payment_request"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Prepaid Accounts
         * @description List credit accounts, newest `opened_on` first, each with its balance at the time of the request, the students
         *     its payer pays for, `topup_pending` and `low_credit`. The filter `low_credit` selects the item's own flag, so the
         *     two cannot disagree.
         */
        get: operations["billing_list_prepaid_accounts"];
        put?: never;
        /**
         * Open Prepaid Account
         * @description Open a credit account for a payer, at balance 0. From `opened_on` on, the payer's ticked lessons are charged to
         *     it, not invoiced: those ticked already that have no active charge are charged now and listed in
         *     `charged_lesson_ids`, and the balance counts them. A payer has one open account at a time, and a new one starts on
         *     or after the day the last one closed. A payer billed by hand is `payer_billed_by_hand`: remove the mark first
         *     (`DELETE /parties/{party_id}/manual-billing`). The `Location` header points to it.
         */
        post: operations["billing_open_prepaid_account"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Prepaid Account
         * @description Read a credit account with its balance at the time of the request, the students its payer pays for,
         *     `topup_pending` and `low_credit`.
         */
        get: operations["billing_get_prepaid_account"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update Prepaid Account
         * @description Change a credit account's default top-up or note. Only the fields that are sent change; an empty body changes
         *     nothing.
         */
        patch: operations["billing_update_prepaid_account"];
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/close": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Close Prepaid Account
         * @description Close a credit account at balance 0. While a lesson after today in `Europe/Berlin` is charged to it, the close
         *     is `prepaid_account_charged_ahead`: untick the lesson, or wait for its day. While a top-up of it is `pending`,
         *     `created` or `unknown`, it is `prepaid_account_topup_outstanding`: issue it in sevDesk and refresh it, discard it,
         *     or reconcile it. So it is while the credit of an issued one waits for `accept-sevdesk-amount`: accept
         *     it, or refresh the invoice if the accept is refused. Any other issued, cancelled, failed or discarded one never
         *     blocks. Any balance other than 0 is
         *     `prepaid_account_not_settled`: settle it with an adjustment or, a minus, with a top-up. `closed_on` becomes today -
         *     tomorrow if a lesson of today is charged - or the day the account opens, if that is later. From then on the
         *     payer's lessons go to the invoice, those found later inside the closed window included, and a new account may open
         *     on or after `closed_on`. A closed account is answered as it is.
         */
        post: operations["billing_close_prepaid_account"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/entries": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Add Prepaid Adjustment
         * @description Post an adjustment to an open credit account: a correction by hand with its sign and a mandatory note, the one
         *     way to correct a balance. A top-up invoice written by hand in sevDesk is entered this way, named in the note. A
         *     closed account stays at balance 0: an adjustment to it is `prepaid_account_closed`.
         */
        post: operations["billing_add_prepaid_adjustment"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/entries/{entry_id}/void": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Void Prepaid Entry
         * @description Void an adjustment of an open credit account: it stops counting, and the row stays with its reason. Only an
         *     adjustment is voided here: a top-up's credit or a lesson's charge - by the `id` the statement shows - is
         *     `prepaid_entry_not_voidable`; it follows its invoice or its lesson. On a closed account it is
         *     `prepaid_account_closed`.
         */
        post: operations["billing_void_prepaid_entry"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/settle": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Settle Prepaid Account
         * @description Charge every lesson in the account's window that is ticked and has no active charge - a `prepaid` block's
         *     lessons - and list them in `charged_lesson_ids`. A tick charges its lesson itself, and opening the account charges
         *     the lessons ticked before; this settles any lesson left over, such as one ticked while the account was opened.
         *     Idempotent: a second call charges nothing. A closed account charges nothing: its lessons go to the invoice.
         */
        post: operations["billing_settle_prepaid_account"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/statement": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Prepaid Statement
         * @description Read a credit account's statement: its top-ups, adjustments and lessons by day - credits before lessons on the
         *     same day, then by when they were posted - with a running balance, in sections. Each top-up starts a section with
         *     the carry-over from the one before (negative included), the lessons per child and the remainder; rows before the
         *     first top-up form a section without one if one of them is active. Computed at the request; voided rows only with
         *     `include_voided`, and the sections are the same with them and without.
         */
        get: operations["billing_get_prepaid_statement"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/topups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create Topup
         * @description Create the sevDesk draft of a top-up with a preview's positions and fingerprint. The draft carries no credit:
         *     no balance changes until sevDesk issues it.
         *
         *     The preview is repeated: its errors answer as there, a blocker is `invoice_blocked`, and a top-up that would
         *     differ now - a rate, a part name, the payer's contact or the day changed, or a top-up of the account was stored
         *     since, so a second create with one preview's fingerprint - is `preview_outdated`; none of them stores or sends
         *     anything. Then the invoice and its positions are stored as `pending` before `saveInvoice` is sent, exactly once.
         *     The answer is `201` with the invoice in the state the call proved: `created` (`drift` when a sum, gross or net, or
         *     the number of positions differs from what was sent, or they could not be read back to prove them equal), `failed`
         *     (rejected or never sent) or `unknown` (not proven: a reconcile decides). In `dry_run` it answers `200` with the
         *     planned draft and stores nothing. The `Location` header of a `201` points to the invoice. A sevDesk read that fails
         *     before anything is stored is `sevdesk_unavailable`; a refused configuration - no token, the account not confirmed,
         *     no hour unit or contact person, the fake sevDesk on a database that is not local - `sevdesk_refused`.
         */
        post: operations["billing_create_topup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/prepaid-accounts/{account_id}/topups/preview": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Preview Topup
         * @description Preview a top-up invoice for the account: one position per child and subject - the subject's part, the minutes
         *     as hours, the child's rate valid today in Berlin, no date -, the sum beside the account's default top-up, the
         *     texts and a fingerprint - or its blockers, with no invoice. Stores nothing and changes no balance.
         *
         *     Without `positions` it proposes the children, subjects and minutes of the last top-up in whole hours at today's
         *     rates (`proposed`) - a remainder top-up in quarter hours is skipped; without one, as before the account's first
         *     top-up, it proposes none, with a total of 0, and no error. `minutes` are whole hours; quarter hours only when the
         *     total pays the account's minus exactly - else, or with a total below 1 cent,
         *     `topup_amount_out_of_range`. A child the account's payer does not pay for now - not among the account's `students`
         *     - is `mixed_payers`. A closed account takes no top-up: `prepaid_account_closed`. Only a top-up without a
         *     blocker reads sevDesk, for the parts' names: a read that fails is `sevdesk_unavailable`, a refused configuration
         *     `sevdesk_refused`.
         */
        post: operations["billing_preview_topup"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/sevdesk-parts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Sevdesk Parts
         * @description List the parts of the configured sevDesk account by name, for the choice of a subject's part. Reads sevDesk and
         *     stores nothing: a read that fails is `sevdesk_unavailable`, a refused configuration `sevdesk_refused`.
         */
        get: operations["billing_list_sevdesk_parts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/students/{party_id}/payer": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Student Payer
         * @description Read who pays for a student now, whether that payer has a sevDesk contact, and whether it is billed by hand.
         *
         *     A lesson that becomes billable stores this payer; lessons that are billable already keep theirs.
         */
        get: operations["billing_get_student_payer"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/students/{party_id}/rates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Rates
         * @description List a student's own rates, newest day first. Each holds from its day until the next one's.
         */
        get: operations["billing_list_rates"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/students/{party_id}/rates/{valid_from}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Rate
         * @description Set the student's rate from that day on. Idempotent; a rate already set for the day is replaced.
         *
         *     A charge keeps the rate it was priced with: a new rate changes no invoice position.
         */
        put: operations["billing_put_rate"];
        post?: never;
        /**
         * Delete Rate
         * @description Remove the rate of that day; the rate before it then holds on. A charge keeps the rate it was priced with.
         */
        delete: operations["billing_delete_rate"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/subject-parts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Subject Parts
         * @description List every CRM subject by title with the sevDesk part it is billed as: `part_id` is `null` while the subject has
         *     no link in the configured sevDesk account, and its lessons are `subject_without_part`. Calls no sevDesk; the
         *     parts' names are in `GET /sevdesk-parts`.
         */
        get: operations["billing_list_subject_parts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/subject-parts/{subject_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Subject Part
         * @description Link the subject to a sevDesk part, from now on: a lesson whose label is the subject's title is billed as it,
         *     without a restart. Stored charges and invoices stay as they are.
         *
         *     sevDesk is read first: a part the account does not list is `sevdesk_part_unknown`. When the subject has another
         *     link than `expected_part_id` by now, it is `subject_part_changed` and nothing changes; the part that is linked
         *     already is no conflict. Writes nothing to sevDesk. A read that fails is `sevdesk_unavailable`, a refused
         *     configuration `sevdesk_refused`.
         */
        put: operations["billing_put_subject_part"];
        post?: never;
        /**
         * Delete Subject Part
         * @description Remove the subject's link in the configured sevDesk account; idempotent. Its open lessons are
         *     `subject_without_part` until it is linked again; stored charges and invoices stay as they are. Without a configured
         *     account it is `sevdesk_refused`. Calls no sevDesk.
         */
        delete: operations["billing_delete_subject_part"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/subjects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Subjects
         * @description List the subject labels that have a sevDesk part, alphabetically: the titles of the CRM subjects linked to one in
         *     the configured sevDesk account. A lesson with one of them never meets `subject_without_part`. Calls no sevDesk;
         *     `GET /subject-parts` lists the subjects without a link too.
         */
        get: operations["billing_list_subjects"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/billing/sync-status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Sync Status
         * @description How current billing's copies are: when the calendar import and the invoice refresh last succeeded and last
         *     ran, the failing run's code and the last success's counts. A source that never ran answers `null` times.
         *
         *     The calendar import runs by itself every 15 minutes; a successful `POST /calendar/import` counts too, a failing
         *     one changes nothing here. The invoice refresh runs by itself once a day at 09:00 Berlin; the refresh route
         *     changes nothing here.
         */
        get: operations["billing_get_sync_status"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/calendar/mailboxes": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Mailboxes
         * @description List the lesson mailboxes by address, ignoring case.
         */
        get: operations["calendar_list_mailboxes"];
        put?: never;
        /**
         * Create Mailbox
         * @description Add a lesson mailbox, active, and store the job that brings its Graph subscription in line.
         *
         *     An address that equals a stored one but for case is `mailbox_already_exists`.
         */
        post: operations["calendar_create_mailbox"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/calendar/mailboxes/{mailbox_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update Mailbox
         * @description Switch a mailbox off or on, or set its rules; a change stores the job that brings Graph in line.
         *
         *     Only the fields that are sent change; an empty body, or one that changes nothing, writes nothing.
         */
        patch: operations["calendar_update_mailbox"];
        trace?: never;
    };
    "/api/v1/calendar/mailboxes/{mailbox_id}/sync": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sync Mailbox
         * @description Ask for a sync of an active mailbox's calendar: the job is stored, and the jobs worker runs it. For a mailbox
         *     that is inactive at the time of the request nothing is stored. Answers without a body.
         */
        post: operations["calendar_sync_mailbox"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/companies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create Company
         * @description Create a company, optionally together with contact infos. The `Location` header points to the party.
         */
        post: operations["crm_create_company"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/companies/{party_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update Company
         * @description Change a company. Only the fields that are sent change; an empty body changes nothing.
         */
        patch: operations["crm_update_company"];
        trace?: never;
    };
    "/api/v1/crm/parties": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Parties
         * @description List and search parties, ordered by name (persons by last name) regardless of case.
         *
         *     With `crm:read:own` the list holds only the parties within the caller's reach.
         */
        get: operations["crm_list_parties"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/parties/{party_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Get Party
         * @description Read a party - a person or a company - with its roles and contact infos.
         *
         *     With `crm:read:own` a party out of the caller's reach is `party_not_found`, like a missing one.
         */
        get: operations["crm_get_party"];
        put?: never;
        post?: never;
        /**
         * Delete Party
         * @description Delete a party together with its roles, contact infos and relations.
         *
         *     Refused while an active Discord link, an external system (sevDesk, Clockodo, Microsoft) or a billing lesson or
         *     rate holds the party. Remove external links first, in the system that owns them; a party with a lesson stays,
         *     since a lesson is never removed. A deactivated Discord link goes with the party.
         */
        delete: operations["crm_delete_party"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/parties/{party_id}/contact-infos": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Add Contact Info
         * @description Add a contact info to a party. The same type and value cannot be added twice.
         */
        post: operations["crm_add_contact_info"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/parties/{party_id}/contact-infos/{contact_info_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Remove Contact Info
         * @description Remove a contact info from a party.
         */
        delete: operations["crm_remove_contact_info"];
        options?: never;
        head?: never;
        /**
         * Update Contact Info
         * @description Change the value or the label of a contact info; its type is immutable. An empty body changes nothing.
         */
        patch: operations["crm_update_contact_info"];
        trace?: never;
    };
    "/api/v1/crm/parties/{party_id}/relations": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Relations
         * @description List the relations of a party in both directions, oldest first; each names the party on the other side.
         */
        get: operations["crm_list_relations"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/parties/{party_id}/relations/{type}/{to_party_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Relation
         * @description Relate two parties: `{party_id}` is `{type}` `{to_party_id}`. Idempotent.
         *
         *     `parent_of` needs a person on both sides, `tutor_of` a tutor and a student, and `pays_for` points
         *     to a person. The answer names the other party, which confirms the pasted ID.
         */
        put: operations["crm_put_relation"];
        post?: never;
        /**
         * Remove Relation
         * @description Remove the relation `{party_id}` is `{type}` `{to_party_id}`.
         */
        delete: operations["crm_remove_relation"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/persons": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Create Person
         * @description Create a person, optionally together with contact infos and the student and tutor roles.
         *
         *     All of it is one transaction: an unknown subject creates nothing. The `Location` header points
         *     to the party. To avoid duplicates, search first: `GET /parties?q=<e-mail>`.
         */
        post: operations["crm_create_person"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/persons/{party_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Update Person
         * @description Change a person. Only the fields that are sent change; an empty body changes nothing.
         */
        patch: operations["crm_update_person"];
        trace?: never;
    };
    "/api/v1/crm/persons/{party_id}/student": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Student Role
         * @description Give a person the student role, or replace its data. Idempotent; `subject_ids` replaces the whole set.
         */
        put: operations["crm_put_student_role"];
        post?: never;
        /**
         * Remove Student Role
         * @description Take the student role away, and with it every `tutor_of` pointing to the person.
         *
         *     The tutors on the other side of those relations change too: their `updated_at` moves. Other relations stay.
         */
        delete: operations["crm_remove_student_role"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/persons/{party_id}/tutor": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Put Tutor Role
         * @description Give a person the tutor role, or replace its data. Idempotent; `subject_ids` replaces the whole set.
         */
        put: operations["crm_put_tutor_role"];
        post?: never;
        /**
         * Remove Tutor Role
         * @description Take the tutor role away, and with it every `tutor_of` starting at the person.
         *
         *     The students on the other side of those relations change too: their `updated_at` moves. Other relations stay.
         */
        delete: operations["crm_remove_tutor_role"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/subjects": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * List Subjects
         * @description List subjects, ordered by title.
         */
        get: operations["crm_list_subjects"];
        put?: never;
        /**
         * Create Subject
         * @description Create a subject. Titles are unique regardless of case.
         */
        post: operations["crm_create_subject"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/crm/subjects/{subject_id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        /**
         * Delete Subject
         * @description Delete a subject that is not assigned to any student or tutor.
         */
        delete: operations["crm_delete_subject"];
        options?: never;
        head?: never;
        /**
         * Update Subject
         * @description Change a subject. Only the fields that are sent change; an empty body changes nothing.
         */
        patch: operations["crm_update_subject"];
        trace?: never;
    };
    "/health": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * System Health Check
         * @description Aggregate health across all dependencies and workers.
         */
        get: operations["system_health_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/dependencies": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Dependencies Health Check
         * @description Aggregate health across all external dependencies.
         */
        get: operations["system_dependencies_health_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/dependencies/{dependency_name}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Dependency Health Check
         * @description Health of a single dependency.
         */
        get: operations["system_dependency_health_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Liveness Check
         * @description Liveness probe: the process is up and serving requests.
         */
        get: operations["system_liveness_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/workers": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Workers Health Check
         * @description Aggregate health across all background workers.
         */
        get: operations["system_workers_health_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/workers/{worker_name}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Worker Health Check
         * @description Health of a single background worker.
         */
        get: operations["system_worker_health_check"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        /**
         * AccessTokenResponse
         * @description A successful token response (RFC 6749, section 5.1). A person's grants add the session's refresh token.
         */
        AccessTokenResponse: {
            /**
             * Access Token
             * Format: password
             * @description The access token: a signed JWT to send as `Authorization: Bearer <token>`.
             */
            access_token: string;
            /**
             * Expires In
             * @description Seconds until the access token expires.
             */
            expires_in: number;
            /**
             * Refresh Expires In
             * @description Only with `refresh_token`: seconds until the session ends for good - it expires absolutely, refreshing
             *     does not extend it.
             */
            refresh_expires_in?: number | null;
            /**
             * Refresh Token
             * @description Only for the `password` and `refresh_token` grants: the session's new refresh token. It replaces the one
             *     presented, which stops working; the knotum API stores only its hash, so this is the one time it can be read.
             */
            refresh_token?: string | null;
            /**
             * Scope
             * @description Scopes the token grants, space-separated and canonical: an unqualified scope implies its `:own` form.
             */
            scope: string;
            /**
             * Token Type
             * @description Always `bearer`.
             */
            token_type: string;
        };
        /**
         * ActionTokenResponse
         * @description A one-time token to hand to the person: an invitation, a password reset or a Discord link code.
         */
        ActionTokenResponse: {
            /**
             * Expires At
             * Format: date-time
             * @description When the token stops working. Issuing another of the same purpose invalidates it earlier.
             */
            expires_at: string;
            /**
             * Token
             * Format: password
             * @description The token. The knotum API stores only its hash, so this is the one time it can be read.
             */
            token: string;
        };
        /** ApplicationClientCreateRequest */
        ApplicationClientCreateRequest: {
            /** Client Id */
            client_id: string;
            /** Description */
            description?: string | null;
            /** Name */
            name: string;
        };
        /**
         * ApplicationClientResponse
         * @description An application client with its scope grants and secrets.
         */
        ApplicationClientResponse: {
            /**
             * Application Scopes
             * @description Scopes granted in `application` mode - what the client may do for itself - sorted.
             */
            application_scopes: string[];
            /**
             * Client Id
             * @description Identifier the client authenticates with at `POST /auth/token`.
             */
            client_id: string;
            /**
             * Created At
             * Format: date-time
             * @description When the client was created.
             */
            created_at: string;
            /**
             * Delegated Scopes
             * @description Scopes granted in `delegated` mode - the most the client may do for a person - sorted.
             */
            delegated_scopes: string[];
            /**
             * Description
             * @description Free-text description; `null` when there is none.
             */
            description: string | null;
            /**
             * Id
             * Format: uuid
             * @description ID of the client; its application tokens carry it as `principal_id`.
             */
            id: string;
            /**
             * Name
             * @description Display name of the client.
             */
            name: string;
            /**
             * Secrets
             * @description Secrets of the client, oldest first, without their values.
             */
            secrets: components["schemas"]["ApplicationClientSecretResponse"][];
            /** @description An `active` client obtains tokens, a `disabled` one does not. */
            status: components["schemas"]["ApplicationClientStatus"];
            /**
             * Updated At
             * Format: date-time
             * @description When the client was last changed.
             */
            updated_at: string;
        };
        /**
         * ApplicationClientScopeGrantRequest
         * @description Scopes to grant an application client in one mode (ADR 0008).
         */
        ApplicationClientScopeGrantRequest: {
            /**
             * @description `application`: what the client may do for itself (`client_credentials`). `delegated`: the most it may do for a
             *     person it acts for; a client-only scope such as `auth:users:login` is refused in this mode.
             */
            mode: components["schemas"]["GrantMode"];
            /**
             * Scopes
             * @description Scopes to grant, e.g. `crm:read`. A scope the client already holds in `mode` stays as it is; if one scope is
             *     refused, none is granted.
             */
            scopes: string[];
        };
        /** ApplicationClientSecretCreateRequest */
        ApplicationClientSecretCreateRequest: {
            /** Expires At */
            expires_at?: string | null;
            /** Label */
            label?: string | null;
        };
        /** ApplicationClientSecretResponse */
        ApplicationClientSecretResponse: {
            /**
             * Created At
             * Format: date-time
             */
            created_at: string;
            /** Expires At */
            expires_at: string | null;
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Label */
            label: string | null;
            /** Last Used At */
            last_used_at: string | null;
            /** Revoked At */
            revoked_at: string | null;
        };
        /**
         * ApplicationClientStatus
         * @enum {string}
         */
        ApplicationClientStatus: "active" | "disabled";
        /** ApplicationClientUpdateRequest */
        ApplicationClientUpdateRequest: {
            /** Description */
            description?: string | null;
            /** Name */
            name?: string | null;
            status?: components["schemas"]["ApplicationClientStatus"] | null;
        };
        /**
         * BillableSubject
         * @description A subject label a lesson can bill: one that has a sevDesk part.
         */
        BillableSubject: {
            /**
             * Label
             * @description The label, as a lesson's `subject` takes it (`Mathe`).
             */
            label: string;
        };
        /**
         * BlockState
         * @description Where a block stands (decision AN).
         * @enum {string}
         */
        BlockState: "ready" | "deferred" | "blocked";
        /** Body_auth_create_token */
        Body_auth_create_token: {
            /**
             * Client Id
             * @description The client's ID, unless it authenticates with HTTP Basic, which wins.
             */
            client_id?: string | null;
            /**
             * Client Secret
             * @description The client's secret, unless it authenticates with HTTP Basic.
             */
            client_secret?: string | null;
            /**
             * Discord User Id
             * @description `urn:knotum:params:oauth:grant-type:discord-user` grant only, required there: the Discord user who sent the command, as a decimal string.
             */
            discord_user_id?: string | null;
            /**
             * Grant Type
             * @description `client_credentials`, `password` (a person's login), `refresh_token` or `urn:knotum:params:oauth:grant-type:discord-user` (a person's token for a linked Discord user).
             */
            grant_type: string;
            /**
             * Password
             * @description `password` grant only, required there: the person's password, at most 128 characters.
             */
            password?: string | null;
            /**
             * Refresh Token
             * @description `refresh_token` grant only, required there: the session's current refresh token.
             */
            refresh_token?: string | null;
            /**
             * Scope
             * @description Space-separated scopes to narrow the token to; without it the token gets all it may hold.
             */
            scope?: string | null;
            /**
             * Username
             * @description `password` grant only, required there: the person's login e-mail address, at most 254 characters.
             */
            username?: string | null;
        };
        /**
         * CalendarAliasCreateRequest
         * @description Body of `POST /calendar/aliases`: a name as written in the lesson calendar, and the student it means.
         */
        CalendarAliasCreateRequest: {
            /**
             * Name
             * @description The name after ` mit ` in a calendar title. It is stored normalised - case, umlauts, hyphens and spaces do not
             *     count - and matches every spelling that normalises alike.
             * @example Erika Mustermann
             */
            name: string;
            /**
             * Student Id
             * Format: uuid
             * @description ID of a party holding the student role.
             */
            student_id: string;
        };
        /**
         * CalendarAliasResponse
         * @description A calendar name mapped to a student: the import assigns an occurrence with this name to the student.
         */
        CalendarAliasResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the alias was stored.
             */
            created_at: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the alias.
             */
            id: string;
            /**
             * Name Normalized
             * @description The name as the import compares it: case-folded, `ä ö ü ß` as `ae oe ue ss`, hyphens and underscores as
             *     spaces, single spaces.
             */
            name_normalized: string;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
        };
        /**
         * CalendarEventAssignRequest
         * @description Body of `POST /calendar/events/{event_id}/assign`: the lesson an occurrence without one stands for.
         */
        CalendarEventAssignRequest: {
            /**
             * Alias
             * @description A calendar name to store as the student's alias, so the import matches it from now on; usually `title_name`.
             */
            alias?: string | null;
            /**
             * Minutes
             * @description The duration to bill, a multiple of 15: the appointment's, or a correction of it.
             * @example 60
             */
            minutes: number;
            /**
             * Student Id
             * Format: uuid
             * @description ID of a party holding the student role.
             */
            student_id: string;
            /**
             * Subject
             * @description The subject as a label (`Mathe`). Surrounding whitespace is stripped.
             * @example Mathe
             */
            subject: string;
        };
        /**
         * CalendarEventResponse
         * @description An occurrence of the lesson calendar that waits for an assignment, or differs from its lesson.
         */
        CalendarEventResponse: {
            /**
             * Cancelled
             * @description Cancelled in the calendar or by the late-cancellation category; also `true` from taking its lesson's
             *     cancellation back until the next import reads the calendar.
             */
            cancelled: boolean;
            /**
             * Changed
             * @description The maintainer has to look: the title names another student or subject than the lesson's (flagged at every
             *     import until the lesson, the title or an alias settles it; a dismiss then clears it); the rules give no lesson;
             *     the appointment of a lesson the import does not change moved, was resized, cancelled or vanished; a lesson could
             *     not follow; or the occurrence could not get its lesson. The vanishing of a `not_held` lesson's
             *     appointment sets only `vanished`; a flag from before stays. Dismissing acknowledges all but another student or
             *     subject, until the occurrence changes again.
             */
            changed: boolean;
            /**
             * Ends At
             * Format: date-time
             * @description When the appointment ends, in UTC, as last seen.
             */
            ends_at: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the occurrence.
             */
            id: string;
            /**
             * Last Seen At
             * Format: date-time
             * @description When an import last read the occurrence: before the last import of its day, it vanished from the calendar.
             */
            last_seen_at: string;
            /**
             * Lesson Id
             * @description ID of the occurrence's lesson, if it has one.
             */
            lesson_id: string | null;
            /**
             * Minutes
             * @description The appointment's length as last seen, in minutes, as the import measures a lesson's: a multiple of 15 from
             *     15 to 1440. `null` for an all-day entry, and for a length no lesson can have - not a multiple of 15, not
             *     positive, longer than 1440 minutes, or a start or end off the whole minute (the reason `duration` for a lesson
             *     title). It is the appointment's, not the lesson's: a lesson may have been corrected since.
             */
            minutes: number | null;
            /**
             * @description Why the rules give no lesson, as last seen - for an occurrence with a lesson too (an assigned one keeps the
             *     reason it waited for); `null` while the rules give a lesson, or when its student has a lesson at that start
             *     already.
             */
            reason: components["schemas"]["NoLessonReason"] | null;
            /**
             * Starts At
             * Format: date-time
             * @description When the appointment starts, in UTC, as last seen.
             */
            starts_at: string;
            /**
             * Student Name
             * @description The display name of the lesson's student - first and last name, as the CRM shows it - for an occurrence with a
             *     lesson; `null` without one. Never the name from the title: that is `title_name`.
             */
            student_name: string | null;
            /**
             * Title Name
             * @description The name after ` mit `, as written, while the occurrence waits for an assignment; `null` otherwise.
             */
            title_name: string | null;
            /**
             * Title Subject
             * @description The text before ` mit ` in the title, if it has one.
             */
            title_subject: string | null;
            /**
             * Vanished
             * @description Gone from the calendar while its lesson stays.
             */
            vanished: boolean;
        };
        /**
         * CalendarImportRequest
         * @description Body of `POST /calendar/import`: a range of days in `Europe/Berlin`, both included, at most 92 days.
         */
        CalendarImportRequest: {
            /**
             * First Day
             * Format: date
             * @description The first day whose occurrences are imported.
             * @example 2026-11-02
             */
            first_day: string;
            /**
             * Last Day
             * Format: date
             * @description The last day whose occurrences are imported; not before `first_day`.
             * @example 2026-11-02
             */
            last_day: string;
        };
        /**
         * CalendarImportResponse
         * @description What an import did, in counts only.
         */
        CalendarImportResponse: {
            /**
             * Changed
             * @description Occurrences of the range flagged `changed` (see `GET /calendar/events`): listed until dismissed - except one
             *     whose title names another student or subject, which is flagged again at every import until it is settled.
             */
            changed: number;
            /**
             * Deleted
             * @description Occurrences deleted: gone from the calendar without a lesson, or 90 days past their start without one.
             */
            deleted: number;
            /**
             * Lessons Created
             * @description Lessons the import proposed: `planned`, or `cancelled` for a late cancellation.
             */
            lessons_created: number;
            /**
             * Lessons Removed
             * @description Untouched `planned` lessons whose appointment vanished from the range before they started.
             */
            lessons_removed: number;
            /**
             * Lessons Updated
             * @description `planned` lessons that followed their appointment: moved, resized or cancelled.
             */
            lessons_updated: number;
            /**
             * Occurrences
             * @description Occurrences read from the calendar and stored as seen.
             */
            occurrences: number;
            /**
             * Unassigned
             * @description Occurrences of the range that wait for an assignment.
             */
            unassigned: number;
        };
        /**
         * CalendarImportStatus
         * @description The calendar import's state: the job's every run, and a successful `POST /calendar/import`.
         */
        CalendarImportStatus: {
            /**
             * Attempted At
             * @description The last run, whatever its outcome; `null` for a source that never ran.
             */
            attempted_at: string | null;
            /** @description What the last successful run did; `null` before the first. */
            counts: components["schemas"]["CalendarImportResponse"] | null;
            /**
             * @description Why the last run failed, as a stable code: the calendar import's `calendar_unavailable`; the invoice refresh's
             *     `sevdesk_unavailable`, or `sevdesk_refused` when the configuration or the account could not be confirmed.
             *     `null` after a success.
             */
            failure: components["schemas"]["SyncFailure"] | null;
            /**
             * Source
             * @description The copy: `calendar_import`, billing's import of the lesson calendar.
             * @constant
             */
            source: "calendar_import";
            /**
             * Succeeded At
             * @description The last run that read everything; `null` before the first.
             */
            succeeded_at: string | null;
        };
        /**
         * CalendarRule
         * @description A rule that gives a calendar event its category. Rules are tried in order; the first whose title pattern and
         *     conditions all hold decides, and an event no rule matches keeps no category. An omitted condition does not
         *     constrain.
         */
        CalendarRule: {
            /**
             * Category
             * @description The category the rule sets: a configured one that is not set by hand.
             */
            category: string;
            /**
             * Location
             * @description A pattern like `title`, matched against the whole location, stripped and ignoring case; `""` matches only an
             *     event without a location. At most 200 characters and 8 `*`; empty, but not blank.
             */
            location?: string | null;
            /**
             * Phone
             * @description `true`: the event's location must be a phone number - an optional leading `+`, then only digits, spaces and
             *     `/ ( ) -`, with 5 to 15 digits; `false`: it must not be one.
             */
            phone?: boolean | null;
            /**
             * Teams
             * @description `true`: the event must be a Teams meeting - an online meeting, or one with Teams as its provider; `false`: it
             *     must not be one.
             */
            teams?: boolean | null;
            /**
             * Title
             * @description A pattern matched against the whole title, stripped and ignoring case: `*` stands for any run of characters,
             *     also none, every other character for itself. 1 to 200 characters, at most 8 `*`, not blank.
             */
            title: string;
        };
        /**
         * CalendarState
         * @description Where a lesson stands with its appointment, from its occurrence's flags.
         * @enum {string}
         */
        CalendarState: "none" | "in_calendar" | "changed" | "vanished";
        /**
         * CancellationChannel
         * @description How a cancellation reached the maintainer (decision AC).
         * @enum {string}
         */
        CancellationChannel: "whatsapp" | "phone" | "email";
        /**
         * CancellationKind
         * @description Who cancelled a lesson (decision AC). The kind fixes the status a cancellation may have.
         * @enum {string}
         */
        CancellationKind: "family" | "maintainer" | "no_show";
        /**
         * CancellationPreview
         * @description What a cancellation would show before it is saved. Nothing is stored.
         */
        CancellationPreview: {
            /**
             * Amount Cents
             * @description What the lesson costs if it is billed, in cents: its `amount_cents` as a lesson read shows it now.
             */
            amount_cents: number;
            /**
             * Minutes Before
             * @description Whole minutes from `cancelled_at` to the start, negative after it; `null` without a time.
             */
            minutes_before: number | null;
            /** @description `late` below 1440 minutes before the start, `in_time` from 1440 on; `null` without a time. */
            notice: components["schemas"]["Notice"] | null;
            /**
             * Suggest Billable
             * @description The 24-hour suggestion, never stored: `true` for a late family cancellation and a no-show, `false` for one in
             *     time and the maintainer's; `null` for a family's cancellation without a time.
             */
            suggest_billable: boolean | null;
        };
        /**
         * CancellationPreviewRequest
         * @description Body of `POST /lessons/{lesson_id}/cancellation/preview`: the cancellation not yet saved.
         */
        CancellationPreviewRequest: {
            /**
             * Cancelled At
             * @description When the cancellation reached the maintainer, on a whole minute: required for `maintainer`, never for
             *     `no_show`.
             */
            cancelled_at?: string | null;
            /** @description Who cancelled: `family`, `maintainer` or `no_show`. */
            kind: components["schemas"]["CancellationKind"];
        };
        /**
         * CancellationReason
         * @description The reason given for a family's late cancellation or a no-show (decision AC, M21): closed and optional, never
         *     free text and never a health value. Nothing computes with it.
         * @enum {string}
         */
        CancellationReason: "emergency" | "school" | "other";
        /**
         * CancellationRequest
         * @description Body of `PUT /lessons/{lesson_id}/cancellation`: kind, time, channel, reason, status and `billable` in one
         *     write.
         *
         *     | `kind` | `status` | `cancelled_at` | `channel` | `billable` | `reason` |
         *     |---|---|---|---|---|---|
         *     | `family` | `cancelled` or `not_held` | optional | optional | as sent; only `cancelled` | only `cancelled` |
         *     | `maintainer` | `not_held` | required | optional | `false` | none |
         *     | `no_show` | `cancelled` | none | none | as sent | optional |
         *
         *     A family's late cancellation is `cancelled`, one in time `not_held`.
         *
         *     A combination off the table is a `422`. Recording the same cancellation again changes nothing; one sent without
         *     `reason` clears a stored reason.
         */
        CancellationRequest: {
            /**
             * Billable
             * @description Whether the lesson is billed; only with status `cancelled`. A late cancellation or a no-show is never
             *     billable by itself: what is sent is what is stored.
             * @default false
             */
            billable: boolean;
            /**
             * Cancelled At
             * @description When the cancellation reached the maintainer, with its UTC offset, on a whole minute. Required for
             *     `maintainer`, optional for `family` (omit it when the time was not recorded), never for `no_show`.
             */
            cancelled_at?: string | null;
            /** @description How it came: `whatsapp`, `phone` or `email`; never for `no_show`. */
            channel?: components["schemas"]["CancellationChannel"] | null;
            /** @description Who cancelled: `family`, `maintainer` or `no_show`. */
            kind: components["schemas"]["CancellationKind"];
            /**
             * @description The reason given for a cancelled lesson: `emergency`, `school` or `other`; only with status `cancelled`.
             *     Recorded for the maintainer's overview; it changes neither `billable` nor the status.
             */
            reason?: components["schemas"]["CancellationReason"] | null;
            /**
             * Status
             * @description `cancelled` for a late family cancellation or a no-show, `not_held` for one in time or the maintainer's.
             * @enum {string}
             */
            status: "cancelled" | "not_held";
        };
        /**
         * CompanyCreateRequest
         * @description Body of `POST /companies`.
         */
        CompanyCreateRequest: {
            /**
             * Contact Infos
             * @description Contact infos to create with the company. The same `type` and `value` must not appear twice.
             * @example [
             *       {
             *         "label": "office",
             *         "type": "email",
             *         "value": "office@musterfirma.example"
             *       }
             *     ]
             */
            contact_infos?: components["schemas"]["ContactInfoCreateRequest"][];
            /**
             * Name
             * @description Name of the company. Surrounding whitespace is stripped.
             * @example Musterfirma GmbH
             */
            name: string;
        };
        /**
         * CompanyDetail
         * @description A party of type `company` with everything that belongs to it.
         */
        CompanyDetail: {
            /**
             * Contact Infos
             * @description Contact infos of the party, ordered by type and value.
             */
            contact_infos: components["schemas"]["ContactInfoResponse"][];
            /**
             * Created At
             * Format: date-time
             * @description When the party was created.
             */
            created_at: string;
            /**
             * Display Name
             * @description Name of the company.
             */
            display_name: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the party.
             */
            id: string;
            /**
             * Name
             * @description Name of the company.
             */
            name: string;
            /**
             * @description Discriminator: always `company`. (enum property replaced by openapi-typescript)
             * @enum {string}
             */
            type: "company";
            /**
             * Updated At
             * Format: date-time
             * @description When anything in the party - the company, a contact info, a relation - last changed.
             */
            updated_at: string;
        };
        /**
         * CompanyUpdateRequest
         * @description Body of `PATCH /companies/{party_id}`: only the fields that are sent change.
         */
        CompanyUpdateRequest: {
            /**
             * Name
             * @description New name of the company. Surrounding whitespace is stripped.
             */
            name?: string;
        };
        /**
         * ContactInfoCreateRequest
         * @description A contact info to attach to a party.
         */
        ContactInfoCreateRequest: {
            /**
             * Label
             * @description Free-text note telling contact infos of the same type apart, e.g. `work`.
             * @example private
             */
            label?: string | null;
            /**
             * @description Kind of the contact info; it cannot be changed later.
             * @example email
             */
            type: components["schemas"]["ContactInfoType"];
            /**
             * Value
             * @description An e-mail address (stored in lowercase) or a phone number, matching `type`.
             *
             *     A phone number is stored in E.164 (`+491711234567`); one written in its national form (`0171 1234567`) is read
             *     as a German number. An extension is not supported - put it into `label`.
             * @example max.mustermann@example.com
             */
            value: string;
        };
        /**
         * ContactInfoResponse
         * @description One way to reach a party.
         */
        ContactInfoResponse: {
            /**
             * Id
             * Format: uuid
             * @description ID of the contact info.
             */
            id: string;
            /**
             * Label
             * @description Free-text note telling contact infos of the same type apart, e.g. `work`.
             */
            label: string | null;
            /** @description Kind of the contact info; it never changes. */
            type: components["schemas"]["ContactInfoType"];
            /**
             * Value
             * @description The normalized value: an e-mail address in lowercase, a phone number in E.164 (`+491711234567`).
             */
            value: string;
        };
        /**
         * ContactInfoType
         * @enum {string}
         */
        ContactInfoType: "email" | "phone";
        /**
         * ContactInfoUpdateRequest
         * @description Body of `PATCH /parties/{party_id}/contact-infos/{contact_info_id}`: only the fields that are sent change.
         *
         *     `type` is immutable and not part of this body; delete the contact info and add another one instead.
         */
        ContactInfoUpdateRequest: {
            /**
             * Label
             * @description New label; `null` clears it.
             */
            label?: string | null;
            /**
             * Value
             * @description New value. It must fit the stored type (422 `invalid_contact_value` otherwise) and is normalized as on create:
             *     an e-mail address to lowercase, a phone number to E.164.
             */
            value?: string;
        };
        /** CreatedClientSecretResponse */
        CreatedClientSecretResponse: {
            /**
             * Client Secret
             * Format: password
             */
            client_secret: string;
            secret: components["schemas"]["ApplicationClientSecretResponse"];
        };
        /**
         * DeferralPutRequest
         * @description Body of `PUT /parties/{party_id}/deferral`: the day the payer's block is ready again. The same day again
         *     changes nothing.
         */
        DeferralPutRequest: {
            /**
             * Until
             * Format: date
             * @description A day in `Europe/Berlin` after today: the block shows as `deferred` until the day before and is `ready` again
             *     on this day by itself. To defer "until the next lesson", send the block's `until_next_lesson`.
             */
            until: string;
        };
        /**
         * DeferralResponse
         * @description A payer's block held back until a day. From `until` on the deferral no longer holds the block; it stays until
         *     it is deleted or replaced.
         */
        DeferralResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the party was first deferred.
             */
            created_at: string;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the payer's party.
             */
            party_id: string;
            /**
             * Until
             * Format: date
             * @description The day in `Europe/Berlin` the block is ready again.
             */
            until: string;
            /**
             * Updated At
             * Format: date-time
             * @description When `until` last changed.
             */
            updated_at: string;
        };
        /** DependenciesHealthCheckResponse */
        DependenciesHealthCheckResponse: {
            /** Checks */
            checks: {
                [key: string]: components["schemas"]["HealthStatus"];
            };
            status: components["schemas"]["HealthStatus"];
        };
        /** DependencyHealthCheckResponse */
        DependencyHealthCheckResponse: {
            dependency_name: components["schemas"]["DependencyName"];
            status: components["schemas"]["HealthStatus"];
        };
        /**
         * DependencyName
         * @enum {string}
         */
        DependencyName: "database";
        /**
         * DiscordLink
         * @description Which Discord account speaks for which person party - identity, written by an admin or by the person with a
         *     one-time link code.
         */
        DiscordLink: {
            /**
             * Active
             * @description `false` once unlinked. The row stays as history; a `PUT` or a redeemed link code links it again.
             */
            active: boolean;
            /**
             * Created At
             * Format: date-time
             * @description When the Discord account was first linked; a move to another party keeps it.
             */
            created_at: string;
            /**
             * Discord User Id
             * @description The Discord user's snowflake, as a decimal string.
             */
            discord_user_id: string;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the person party the Discord account speaks for.
             */
            party_id: string;
            /**
             * Updated At
             * Format: date-time
             * @description When the link was last linked, moved or unlinked - what `updated_since` compares.
             */
            updated_at: string;
        };
        /**
         * DiscordLinkRedeemRequest
         * @description Body of `POST /discord-links/redeem`: a one-time link code and the Discord user who sent it.
         */
        DiscordLinkRedeemRequest: {
            /**
             * Discord User Id
             * @description The snowflake of the Discord user who sent the code, as a decimal string; a JSON number is refused. Always the
             *     sender, never an ID from a command option.
             * @example 123456789012345678
             */
            discord_user_id: string;
            /**
             * Token
             * @description The Discord link code the person typed into the bot.
             * @example sf_ua_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
             */
            token: string;
        };
        /**
         * DiscordLinkRequest
         * @description Body of `PUT /discord-links/{discord_user_id}`.
         */
        DiscordLinkRequest: {
            /**
             * Party Id
             * Format: uuid
             * @description ID of the person party the Discord account speaks for. A company is refused; the party needs no user account.
             * @example 7d9f4f3e-1c2b-4a5d-9e8f-0a1b2c3d4e5f
             */
            party_id: string;
        };
        /**
         * DisplayState
         * @description What an invoice shows: its state, or - once issued - its payment state as sevDesk last reported it.
         * @enum {string}
         */
        DisplayState: "pending" | "unknown" | "failed" | "draft" | "cancelled" | "discarded" | "paid" | "overdue" | "partly_paid" | "open" | "needs_check";
        /**
         * ErrorResponse
         * @description Body of every non-2xx response (ADR 0006).
         */
        ErrorResponse: {
            /**
             * Code
             * @description Stable, machine-readable identifier in `snake_case`. Branch on this, never on `detail`.
             */
            code: string;
            /**
             * Detail
             * @description Human-readable message. Safe to show; never contains internals.
             */
            detail: string;
            /**
             * Errors
             * @description Present only for request-validation failures: one entry per offending field.
             */
            errors?: components["schemas"]["FieldError"][] | null;
        };
        /**
         * FieldError
         * @description One offending field of a request that failed validation.
         */
        FieldError: {
            /**
             * Loc
             * @description Path to the field, starting with its location (`path`, `query`, `body`, ...).
             */
            loc: (string | number)[];
            /**
             * Message
             * @description Human-readable reason the value was rejected.
             */
            message: string;
            /**
             * Type
             * @description Machine-readable identifier of the violated rule (e.g. `less_than_equal`).
             */
            type: string;
        };
        /**
         * GrantMode
         * @enum {string}
         */
        GrantMode: "application" | "delegated";
        /** HealthCheckResponse */
        HealthCheckResponse: {
            status: components["schemas"]["HealthStatus"];
        };
        /**
         * HealthStatus
         * @enum {string}
         */
        HealthStatus: "ok" | "unhealthy" | "error";
        /**
         * InvoiceCreateRequest
         * @description Body of `POST /invoices`: the selection of a preview without a blocker and that preview's fingerprint.
         */
        InvoiceCreateRequest: {
            /**
             * Fingerprint
             * @description The `fingerprint` of the preview of these lessons: a create whose selection would make another invoice now is
             *     `preview_outdated`.
             */
            fingerprint: string;
            /**
             * Lesson Ids
             * @description IDs of the lessons, each once, at most 100.
             */
            lesson_ids: string[];
        };
        /**
         * InvoiceDetailResponse
         * @description An invoice with its positions and its history.
         */
        InvoiceDetailResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the invoice was stored.
             */
            created_at: string;
            /**
             * Delivery From
             * Format: date
             * @description The first lesson's Berlin day; a top-up's is the day of its draft.
             */
            delivery_from: string;
            /**
             * Delivery Until
             * @description The last lesson's Berlin day; `null` when every lesson falls on `delivery_from`, and for a top-up.
             */
            delivery_until: string | null;
            /**
             * @description What the invoice shows, derived on every read: `pending`, `unknown`, `failed`, `cancelled` and `discarded` as
             *     its state; `draft` for `created`; once `issued`, from what sevDesk last reported - `paid` (status 1000, something
             *     paid), `overdue` (status 200 or 750, `due_on` before today in Berlin, something open; it wins over partly paid),
             *     `partly_paid` (status 750), `open` (status 200), and `needs_check` for anything else: more paid than the gross
             *     sum on status 200 or 750, or status 1000 with nothing paid (a cancellation not yet marked). `drift` stays a flag of
             *     its own.
             */
            display_state: components["schemas"]["DisplayState"];
            /**
             * Drift
             * @description sevDesk's positions or a sum, gross or net, differ from what was sent, or could not be read back to prove them
             *     equal: the maintainer checks the draft in sevDesk. Never on an issued top-up: `sevdesk_amount_differs` takes its
             *     place.
             */
            drift: boolean;
            /**
             * Due On
             * @description The day the invoice is due, as of the last refresh: sevDesk's invoice date plus its payment term (`timeToPay`),
             *     or plus 14 days while sevDesk reports none; `null` until a refresh read it.
             */
            due_on: string | null;
            /**
             * History
             * @description What its stored columns say, in this order: created, sent, partly paid, paid, overdue, cancelled or
             *     discarded.
             */
            history: components["schemas"]["InvoiceHistoryEntryResponse"][];
            /**
             * Hours Total
             * @description A top-up's hours from its positions as the knotum API sent them, as an exact decimal string (`2`, `1.25`):
             *     `topup_minutes` / 60; `null` for `lessons`. A sum accepted from sevDesk (`accept-sevdesk-amount`) changes the
             *     credit, not these hours. The credit left in hours is the account's `hours_left`.
             */
            hours_total: string | null;
            /**
             * Id
             * Format: uuid
             * @description ID of the invoice.
             */
            id: string;
            /**
             * Invoice Date
             * Format: date
             * @description The invoice's date, a Berlin day.
             */
            invoice_date: string;
            /** @description What the invoice bills: `lessons`, or `topup` - credit for a credit account, with no lesson. */
            kind: components["schemas"]["InvoiceKind"];
            /**
             * Lesson Count
             * @description The invoice's lessons: its charges, voided ones included - a cancelled invoice still counts its lessons; 0 for a
             *     top-up.
             */
            lesson_count: number;
            /**
             * Open Cents
             * @description What is left to pay (`sumGross` minus `paidAmount`), in cents, while the display state is `open`,
             *     `partly_paid` or `overdue`; 0 when `paid`; `null` otherwise.
             */
            open_cents: number | null;
            /**
             * Paid Cents
             * @description What sevDesk last reported paid (`paidAmount`), in cents, a part payment included; `null` until a refresh read
             *     it.
             */
            paid_cents: number | null;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer, the invoice's recipient.
             */
            payer_id: string;
            /**
             * Payer Name
             * @description The payer's name as the CRM shows it: first and last name of a person, or the company's name.
             */
            payer_name: string;
            /**
             * Positions
             * @description Every charge of the invoice by the lesson's start, voided ones included; a top-up's positions in the order they
             *     were sent.
             */
            positions: components["schemas"]["InvoicePositionResponse"][];
            /**
             * Prepaid Account Id
             * @description ID of the credit account a top-up adds credit to - its statement's section shows the top-up's use; `null` for
             *     `lessons`.
             */
            prepaid_account_id: string | null;
            /**
             * Sevdesk Amount Differs
             * @description An issued top-up whose credit differs from the gross sum sevDesk last reported, or that has no credit:
             *     `accept-sevdesk-amount` books the sum sevDesk shows, except on a closed account. A top-up has none when sevDesk
             *     reported it with a sum of 0 or cancelled at first - a cancelled one is settled with `mark-cancelled` -, or when its
             *     account closed before the issue. `false` for any other invoice.
             */
            sevdesk_amount_differs: boolean;
            /**
             * Sevdesk Invoice Id
             * @description sevDesk's id of the invoice, for the link into sevDesk; `null` until the draft is known to exist.
             */
            sevdesk_invoice_id: string | null;
            /**
             * Sevdesk Missing
             * @description sevDesk's last read answered that it does not know the invoice: a draft deleted there waits for `discard`, an
             *     issued one for the maintainer. Nothing is voided by it; the next successful refresh clears it.
             */
            sevdesk_missing: boolean;
            /**
             * Sevdesk Number
             * @description sevDesk's invoice number; `null` until sevDesk assigns one, final once the invoice is issued.
             */
            sevdesk_number: string | null;
            /**
             * Sevdesk Total Cents
             * @description The gross sum sevDesk last reported (`sumGross`), in cents; `null` until read.
             */
            sevdesk_total_cents: number | null;
            /**
             * @description `pending` (stored, the sevDesk call has no outcome yet), `created` (the draft exists in sevDesk), `failed`
             *     (sevDesk rejected it or it was never sent: its lessons are open again), `unknown` (the draft may exist: its
             *     lessons stay charged until a reconcile decides), `issued`, `cancelled` or `discarded`.
             */
            state: components["schemas"]["InvoiceState"];
            /**
             * Topup Minutes
             * @description A top-up's positions' minutes summed - the credit bought, in minutes; `null` for `lessons`.
             */
            topup_minutes: number | null;
            /**
             * Total Cents
             * @description The sum of the invoice's positions as the knotum API sent them, in cents.
             */
            total_cents: number;
            /**
             * Unpaid Over 14 Days
             * @description A top-up still owed - display state `open`, `partly_paid` or `overdue` - more than 14 days after its invoice
             *     date. `false` for any other invoice.
             */
            unpaid_over_14_days: boolean;
        };
        /**
         * InvoiceDifference
         * @description What a refresh found to differ from the invoice as the knotum API sent it (``drift``).
         * @enum {string}
         */
        InvoiceDifference: "sum" | "positions";
        /**
         * InvoiceEvent
         * @description An entry of an invoice's history, each derived from stored columns.
         * @enum {string}
         */
        InvoiceEvent: "created" | "sent" | "partly_paid" | "paid" | "overdue" | "cancelled" | "discarded";
        /**
         * InvoiceHistoryEntryResponse
         * @description What happened to the invoice, as far as its stored columns say; no event log is kept.
         */
        InvoiceHistoryEntryResponse: {
            /**
             * At
             * @description The instant of `created`, `sent`, `cancelled` and `discarded`; `null` for the others.
             */
            at: string | null;
            /**
             * @description `created` (stored, `at`), `sent` (sevDesk's send time, `at`), `partly_paid` (`paid_cents`; sevDesk reports no
             *     day for a part payment), `paid` (sevDesk's payment day, `on`, and `paid_cents`), `overdue` (due on `on` and not
             *     paid since), `cancelled` or `discarded` (when its charges were voided, `at`).
             */
            event: components["schemas"]["InvoiceEvent"];
            /**
             * On
             * @description The Berlin day of `paid` (`null` when sevDesk reports none) and the due day of `overdue`; `null` for the
             *     others.
             */
            on: string | null;
            /**
             * Paid Cents
             * @description What sevDesk reports paid, in cents, on `partly_paid` and `paid`; `null` for the others.
             */
            paid_cents: number | null;
        };
        /**
         * InvoiceKind
         * @description What an invoice bills (billing spec, "Tables"; SFP-2a).
         * @enum {string}
         */
        InvoiceKind: "lessons" | "topup";
        /**
         * InvoicePositionResponse
         * @description A lesson of the invoice as its charge froze it at the create; a voided charge stays, with `voided_at`. On a
         *     top-up: a child's and subject's position as sent, with no lesson.
         */
        InvoicePositionResponse: {
            /**
             * Amount Cents
             * @description The position's amount as frozen, in cents.
             */
            amount_cents: number;
            /**
             * Description
             * @description The position's description as sent: the lesson's day and time; on a top-up, the prepayment's text.
             */
            description: string;
            /**
             * Lesson Id
             * @description ID of the lesson; `null` on a top-up.
             */
            lesson_id: string | null;
            /**
             * Minutes
             * @description The lesson's minutes as charged; on a top-up, the minutes bought (whole hours, quarter hours in a remainder
             *     top-up).
             */
            minutes: number;
            /**
             * Part Name
             * @description The position's name as sent: the sevDesk part's name.
             */
            part_name: string;
            /**
             * Starts At
             * @description When the lesson starts now: a charge stores no start. While the charge counts, the lesson cannot be edited;
             *     once it is voided - the invoice cancelled, discarded or failed - the lesson may move, and this shows the new start
             *     while `description` keeps the text that was sent. `null` on a top-up.
             */
            starts_at: string | null;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the lesson's student when it was charged; on a top-up, the child the credit is bought for.
             */
            student_id: string;
            /**
             * Student Name
             * @description The student's name as the CRM shows it.
             */
            student_name: string;
            /**
             * Subject
             * @description The lesson's subject label (`Mathe`) now: a charge stores no subject, so after a void it may differ from what
             *     was sent, as `starts_at` may. On a top-up, the label as requested.
             */
            subject: string;
            /**
             * Voided At
             * @description When the charge stopped counting - the invoice failed, was discarded or cancelled; `null` while it counts, and
             *     always on a top-up, whose positions are never voided.
             */
            voided_at: string | null;
        };
        /**
         * InvoicePreviewRequest
         * @description Body of `POST /invoices/preview`: the lessons of one payer for one invoice - a block's `lesson_ids`, or some
         *     of them.
         */
        InvoicePreviewRequest: {
            /**
             * Lesson Ids
             * @description IDs of the lessons, each once, at most 100.
             */
            lesson_ids: string[];
        };
        /**
         * InvoicePreviewResponse
         * @description What the selection would make: the planned invoice and its fingerprint, or every blocker at once.
         */
        InvoicePreviewResponse: {
            /**
             * Blockers
             * @description Every blocker, in the order of the closed list; empty when the invoice can be created.
             */
            blockers: components["schemas"]["PreviewBlockerItem"][];
            /**
             * Fingerprint
             * @description What the create compares to refuse an outdated preview: it changes with the payer, its sevDesk contact, any
             *     rate, duration, part name, text or date of the invoice. `null` while a blocker is reported.
             */
            fingerprint: string | null;
            /** @description The planned invoice; `null` while a blocker is reported. */
            invoice: components["schemas"]["PlannedInvoiceResponse"] | null;
            /**
             * Lesson Ids
             * @description IDs of the selection, by start: what a create sends with the fingerprint.
             */
            lesson_ids: string[];
            /**
             * Payer Id
             * @description ID of the lessons' stored payer, the invoice's recipient; `null` when no lesson has one.
             */
            payer_id: string | null;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it; `null` without a payer.
             */
            payer_name: string | null;
            /**
             * Warnings
             * @description Every warning; a warning blocks nothing.
             */
            warnings: components["schemas"]["PreviewWarningItem"][];
        };
        /**
         * InvoiceReconcileResponse
         * @description An invoice as a reconcile left it, and the drafts it could not decide between.
         */
        InvoiceReconcileResponse: {
            /**
             * Candidates
             * @description While the invoice stays `pending` or `unknown`: every draft that may be its own - several that match, or ones
             *     that differ - for the maintainer to compare in sevDesk. Empty once it is `created` or `failed`.
             */
            candidates: components["schemas"]["ReconcileCandidateResponse"][];
            /** @description The invoice as stored after the reconcile: `created` with its draft, `failed`, or as it was. */
            invoice: components["schemas"]["InvoiceResponse"];
        };
        /**
         * InvoiceRefreshCountsResponse
         * @description What a run of the scheduled refresh did, in counts only.
         */
        InvoiceRefreshCountsResponse: {
            /**
             * Failed
             * @description Invoices whose read failed or could not be stored: nothing stored for them.
             */
            failed: number;
            /**
             * Missing
             * @description Invoices sevDesk answered `404` for: flagged `sevdesk_missing`, nothing voided.
             */
            missing: number;
            /**
             * Refreshed
             * @description Invoices read and stored.
             */
            refreshed: number;
        };
        /**
         * InvoiceRefreshResponse
         * @description An invoice as a refresh read it from sevDesk, and what differs from what the knotum API sent.
         */
        InvoiceRefreshResponse: {
            /**
             * Differences
             * @description What differs: `sum` - sevDesk's `sumGross` or `sumNet` is not `total_cents`, or its positions' gross sums do not
             *     add up to it; `sumNet` alone differs when the tax was changed and the gross sum kept - and `positions` - the
             *     positions differ from the lessons charged in number, quantity, price or description. Empty when the draft is as it
             *     was sent.
             */
            differences: components["schemas"]["InvoiceDifference"][];
            /**
             * @description The invoice as stored after the refresh: `issued` once sevDesk reports it so, with the payment state sevDesk
             *     reports, `drift` set exactly when `differences` is not empty - or, when sevDesk does not know it, flagged
             *     `sevdesk_missing` with everything else as the last read left it.
             */
            invoice: components["schemas"]["InvoiceResponse"];
        };
        /**
         * InvoiceRefreshStatus
         * @description The scheduled invoice refresh's state: once a day at 09:00 Berlin, at most 50 invoices a run, the rest in the
         *     runs that follow at once. A run fails only when sevDesk's account cannot be confirmed or every read it tried
         *     failed. `null` times until it first runs; `POST /invoices/{invoice_id}/refresh` changes nothing here.
         */
        InvoiceRefreshStatus: {
            /**
             * Attempted At
             * @description The last run, whatever its outcome; `null` for a source that never ran.
             */
            attempted_at: string | null;
            /** @description What the last successful run did; `null` before the first. */
            counts: components["schemas"]["InvoiceRefreshCountsResponse"] | null;
            /**
             * @description Why the last run failed, as a stable code: the calendar import's `calendar_unavailable`; the invoice refresh's
             *     `sevdesk_unavailable`, or `sevdesk_refused` when the configuration or the account could not be confirmed.
             *     `null` after a success.
             */
            failure: components["schemas"]["SyncFailure"] | null;
            /**
             * Source
             * @description The copy: `invoice_refresh`, billing's read of the invoices' state in sevDesk.
             * @constant
             */
            source: "invoice_refresh";
            /**
             * Succeeded At
             * @description The last run that read everything; `null` before the first.
             */
            succeeded_at: string | null;
        };
        /**
         * InvoiceResponse
         * @description An invoice of one payer as the knotum API stored it, with what sevDesk last reported.
         */
        InvoiceResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the invoice was stored.
             */
            created_at: string;
            /**
             * Delivery From
             * Format: date
             * @description The first lesson's Berlin day; a top-up's is the day of its draft.
             */
            delivery_from: string;
            /**
             * Delivery Until
             * @description The last lesson's Berlin day; `null` when every lesson falls on `delivery_from`, and for a top-up.
             */
            delivery_until: string | null;
            /**
             * @description What the invoice shows, derived on every read: `pending`, `unknown`, `failed`, `cancelled` and `discarded` as
             *     its state; `draft` for `created`; once `issued`, from what sevDesk last reported - `paid` (status 1000, something
             *     paid), `overdue` (status 200 or 750, `due_on` before today in Berlin, something open; it wins over partly paid),
             *     `partly_paid` (status 750), `open` (status 200), and `needs_check` for anything else: more paid than the gross
             *     sum on status 200 or 750, or status 1000 with nothing paid (a cancellation not yet marked). `drift` stays a flag of
             *     its own.
             */
            display_state: components["schemas"]["DisplayState"];
            /**
             * Drift
             * @description sevDesk's positions or a sum, gross or net, differ from what was sent, or could not be read back to prove them
             *     equal: the maintainer checks the draft in sevDesk. Never on an issued top-up: `sevdesk_amount_differs` takes its
             *     place.
             */
            drift: boolean;
            /**
             * Due On
             * @description The day the invoice is due, as of the last refresh: sevDesk's invoice date plus its payment term (`timeToPay`),
             *     or plus 14 days while sevDesk reports none; `null` until a refresh read it.
             */
            due_on: string | null;
            /**
             * Hours Total
             * @description A top-up's hours from its positions as the knotum API sent them, as an exact decimal string (`2`, `1.25`):
             *     `topup_minutes` / 60; `null` for `lessons`. A sum accepted from sevDesk (`accept-sevdesk-amount`) changes the
             *     credit, not these hours. The credit left in hours is the account's `hours_left`.
             */
            hours_total: string | null;
            /**
             * Id
             * Format: uuid
             * @description ID of the invoice.
             */
            id: string;
            /**
             * Invoice Date
             * Format: date
             * @description The invoice's date, a Berlin day.
             */
            invoice_date: string;
            /** @description What the invoice bills: `lessons`, or `topup` - credit for a credit account, with no lesson. */
            kind: components["schemas"]["InvoiceKind"];
            /**
             * Lesson Count
             * @description The invoice's lessons: its charges, voided ones included - a cancelled invoice still counts its lessons; 0 for a
             *     top-up.
             */
            lesson_count: number;
            /**
             * Open Cents
             * @description What is left to pay (`sumGross` minus `paidAmount`), in cents, while the display state is `open`,
             *     `partly_paid` or `overdue`; 0 when `paid`; `null` otherwise.
             */
            open_cents: number | null;
            /**
             * Paid Cents
             * @description What sevDesk last reported paid (`paidAmount`), in cents, a part payment included; `null` until a refresh read
             *     it.
             */
            paid_cents: number | null;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer, the invoice's recipient.
             */
            payer_id: string;
            /**
             * Payer Name
             * @description The payer's name as the CRM shows it: first and last name of a person, or the company's name.
             */
            payer_name: string;
            /**
             * Prepaid Account Id
             * @description ID of the credit account a top-up adds credit to - its statement's section shows the top-up's use; `null` for
             *     `lessons`.
             */
            prepaid_account_id: string | null;
            /**
             * Sevdesk Amount Differs
             * @description An issued top-up whose credit differs from the gross sum sevDesk last reported, or that has no credit:
             *     `accept-sevdesk-amount` books the sum sevDesk shows, except on a closed account. A top-up has none when sevDesk
             *     reported it with a sum of 0 or cancelled at first - a cancelled one is settled with `mark-cancelled` -, or when its
             *     account closed before the issue. `false` for any other invoice.
             */
            sevdesk_amount_differs: boolean;
            /**
             * Sevdesk Invoice Id
             * @description sevDesk's id of the invoice, for the link into sevDesk; `null` until the draft is known to exist.
             */
            sevdesk_invoice_id: string | null;
            /**
             * Sevdesk Missing
             * @description sevDesk's last read answered that it does not know the invoice: a draft deleted there waits for `discard`, an
             *     issued one for the maintainer. Nothing is voided by it; the next successful refresh clears it.
             */
            sevdesk_missing: boolean;
            /**
             * Sevdesk Number
             * @description sevDesk's invoice number; `null` until sevDesk assigns one, final once the invoice is issued.
             */
            sevdesk_number: string | null;
            /**
             * Sevdesk Total Cents
             * @description The gross sum sevDesk last reported (`sumGross`), in cents; `null` until read.
             */
            sevdesk_total_cents: number | null;
            /**
             * @description `pending` (stored, the sevDesk call has no outcome yet), `created` (the draft exists in sevDesk), `failed`
             *     (sevDesk rejected it or it was never sent: its lessons are open again), `unknown` (the draft may exist: its
             *     lessons stay charged until a reconcile decides), `issued`, `cancelled` or `discarded`.
             */
            state: components["schemas"]["InvoiceState"];
            /**
             * Topup Minutes
             * @description A top-up's positions' minutes summed - the credit bought, in minutes; `null` for `lessons`.
             */
            topup_minutes: number | null;
            /**
             * Total Cents
             * @description The sum of the invoice's positions as the knotum API sent them, in cents.
             */
            total_cents: number;
            /**
             * Unpaid Over 14 Days
             * @description A top-up still owed - display state `open`, `partly_paid` or `overdue` - more than 14 days after its invoice
             *     date. `false` for any other invoice.
             */
            unpaid_over_14_days: boolean;
        };
        /**
         * InvoiceState
         * @description Where an invoice stands (billing spec, "Invoice states").
         * @enum {string}
         */
        InvoiceState: "pending" | "created" | "failed" | "unknown" | "issued" | "cancelled" | "discarded";
        /**
         * InvoiceSummaryResponse
         * @description The invoice list at a glance.
         */
        InvoiceSummaryResponse: {
            /** @description The number of invoices in each view. */
            counts: components["schemas"]["InvoiceViewCounts"];
            /**
             * Open Cents
             * @description The sum of `open_cents` over the view `open` - the display states `open`, `partly_paid` and `overdue` - so a
             *     part payment counts by what is left to pay; in cents. An overpaid invoice is `needs_check`, in the view `attention`,
             *     and never lowers the sum.
             */
            open_cents: number;
            /**
             * Refresh Succeeded At
             * @description When the scheduled invoice refresh last succeeded (`GET /sync-status`'s `invoice_refresh`): how old the payment
             *     states are, at most. It runs once a day at 09:00 Berlin; `null` before the first run.
             */
            refresh_succeeded_at: string | null;
            /**
             * Sending Enabled
             * @description Whether the knotum API sends invoices (`BILLING__SEND_INVOICES`): `false` while it only creates drafts, so the
             *     admin labels its button "create", not "create and send".
             */
            sending_enabled: boolean;
        };
        /**
         * InvoiceView
         * @description A view of the invoice list (billing spec, "The invoice list"): which display states and flags it holds.
         * @enum {string}
         */
        InvoiceView: "all" | "draft" | "open" | "overdue" | "paid" | "cancelled" | "attention";
        /**
         * InvoiceViewCounts
         * @description The number of invoices in each view of `GET /invoices`: each equals that view's `total`.
         */
        InvoiceViewCounts: {
            /**
             * All
             * @description Every invoice.
             */
            all: number;
            /**
             * Attention
             * @description What waits for a person: `pending`, `unknown`, `needs_check`, and a `created` or `issued` invoice with
             *     `drift` or `sevdesk_missing`.
             */
            attention: number;
            /**
             * Cancelled
             * @description The display states `cancelled` and `discarded`.
             */
            cancelled: number;
            /**
             * Draft
             * @description The drafts (`created`).
             */
            draft: number;
            /**
             * Open
             * @description The display states `open`, `partly_paid` and `overdue`.
             */
            open: number;
            /**
             * Overdue
             * @description The display state `overdue`.
             */
            overdue: number;
            /**
             * Paid
             * @description The display state `paid`.
             */
            paid: number;
        };
        /**
         * LessonCancellation
         * @description A recorded cancellation: who cancelled, when and how it reached the maintainer.
         */
        LessonCancellation: {
            /**
             * Cancelled At
             * @description When the cancellation reached the maintainer, in UTC; `null` for a `no_show` and for a family's cancellation
             *     recorded without a time.
             */
            cancelled_at: string | null;
            /** @description How it came: `whatsapp`, `phone` or `email`; `null` when not recorded. */
            channel: components["schemas"]["CancellationChannel"] | null;
            /** @description `family`, `maintainer` or `no_show`. */
            kind: components["schemas"]["CancellationKind"];
            /**
             * Minutes Before
             * @description Whole minutes from `cancelled_at` to the start, negative when the cancellation came after it; `null` without a
             *     time.
             */
            minutes_before: number | null;
            /** @description `late` below 1440 minutes before the start, `in_time` from 1440 on; `null` without a time. */
            notice: components["schemas"]["Notice"] | null;
            /** @description The reason given for a cancelled lesson: `emergency`, `school` or `other`; `null` when none was given. */
            reason: components["schemas"]["CancellationReason"] | null;
            /**
             * Suggest Billable
             * @description The 24-hour suggestion, never stored and never applied: `true` for a late family cancellation and a no-show,
             *     `false` for one in time and the maintainer's; `null` for a family's cancellation without a time. `billable` is
             *     what the maintainer sends.
             */
            suggest_billable: boolean | null;
        };
        /**
         * LessonCreateRequest
         * @description Body of `POST /lessons`: a lesson added by hand. It starts `planned` and not billable, or - with `status`
         *     `held` - ticked at once: billable, with its payer stored, and confirmed.
         */
        LessonCreateRequest: {
            /**
             * Minutes
             * @description The duration, a multiple of 15.
             * @example 60
             */
            minutes: number;
            /**
             * Note
             * @description Free-text note.
             */
            note?: string | null;
            /**
             * Rate Cents Per Hour
             * @description The lesson's own rate in cents per hour: 0 or more, divisible by 4. Omit it for the student's rate or the
             *     default. A read's `rate_cents_per_hour` is the resolved price and is never sent here; a read's
             *     `own_rate_cents_per_hour` is this value.
             */
            rate_cents_per_hour?: number | null;
            /**
             * Starts At
             * Format: date-time
             * @description When the lesson starts, with its UTC offset (`Z` or `+01:00`), on a whole minute.
             * @example 2026-11-02T16:00:00+01:00
             */
            starts_at: string;
            /**
             * Status
             * @description `planned` (the default), or `held` to add and tick the lesson in one call.
             * @default planned
             * @enum {string}
             */
            status: "planned" | "held";
            /**
             * Student Id
             * Format: uuid
             * @description ID of a party holding the student role.
             */
            student_id: string;
            /**
             * Subject
             * @description The subject as a label (`Mathe`). Surrounding whitespace is stripped.
             * @example Mathe
             */
            subject: string;
        };
        /**
         * LessonPayerResponse
         * @description The payer stored on a lesson.
         */
        LessonPayerResponse: {
            /**
             * Billable
             * @description Whether the lesson is billable; only a billable lesson stores a payer.
             */
            billable: boolean;
            /**
             * Lesson Id
             * Format: uuid
             * @description ID of the lesson.
             */
            lesson_id: string;
            /**
             * Payer Id
             * @description The payer stored on the lesson. `null` when the lesson is not billable, or when several parties pay for the
             *     student: such a lesson is not billed until it has a payer.
             */
            payer_id: string | null;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
        };
        /**
         * LessonQuote
         * @description What a lesson would have, were it added or edited now. Nothing is stored; the amount is never sent back - an own
         *     rate is the only override.
         */
        LessonQuote: {
            /**
             * Amount Cents
             * @description The amount in cents: `minutes // 15 * (rate_cents_per_hour // 4)`, as the invoice preview would freeze it.
             */
            amount_cents: number;
            /**
             * Holdable
             * @description Whether a lesson with the sent `starts_at` can be `held` at the request's time: it starts at most 30 minutes
             *     later, exactly 30 minutes included, or has started. While `false`, a write that would leave it `held` is
             *     `lesson_not_started`.
             */
            holdable: boolean;
            /**
             * Payer Id
             * @description ID of the student's payer as the CRM resolves it now: the one party that pays for the student, else the
             *     student; `null` when several parties do. A billable lesson whose student and Berlin day stay keeps its stored
             *     payer.
             */
            payer_id: string | null;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it; `null` without a payer.
             */
            payer_name: string | null;
            /**
             * Rate Cents Per Hour
             * @description The rate in cents per hour: the own rate, else the student's rate valid on the Berlin day of `starts_at`, else
             *     the default. A lesson charged to a credit account keeps the rate frozen on its charge while its student, Berlin day
             *     and own rate stay.
             */
            rate_cents_per_hour: number;
            /** @description Where the rate comes from: `lesson` (the own rate), `student` or `default`. */
            rate_source: components["schemas"]["RateSource"];
            /**
             * @description The path the lesson would take, not being charged: `prepaid` when the payer's open credit account was opened on
             *     or before the lesson's day in `Europe/Berlin`, else `manual` when the payer is billed by hand, else `invoice`.
             */
            route: components["schemas"]["LessonRoute"];
        };
        /**
         * LessonQuoteRequest
         * @description Body of `POST /lessons/quote`: a lesson not yet added, or - with `lesson_id` - an edit not yet saved.
         */
        LessonQuoteRequest: {
            /**
             * Lesson Id
             * @description The lesson an edit would change: the quote is then what `PATCH /lessons/{lesson_id}` with these values would
             *     leave it at.
             */
            lesson_id?: string | null;
            /**
             * Minutes
             * @description The duration, a multiple of 15.
             * @example 60
             */
            minutes: number;
            /**
             * Rate Cents Per Hour
             * @description The lesson's own rate in cents per hour: 0 or more, divisible by 4. Omit it, or send `null`, for the student's
             *     rate or the default. With `lesson_id` it is read as by `PATCH /lessons/{lesson_id}`: omitted it keeps the lesson's
             *     own rate, `null` clears it. Never send a read's resolved `rate_cents_per_hour`.
             */
            rate_cents_per_hour?: number | null;
            /**
             * Starts At
             * Format: date-time
             * @description When the lesson would start, with its UTC offset (`Z` or `+01:00`), on a whole minute: its Berlin day picks
             *     the student's rate and the route.
             * @example 2026-11-02T16:00:00+01:00
             */
            starts_at: string;
            /**
             * Student Id
             * Format: uuid
             * @description ID of a party holding the student role.
             */
            student_id: string;
        };
        /**
         * LessonResponse
         * @description One appointment of one student.
         */
        LessonResponse: {
            /**
             * Amount Cents
             * @description What the lesson costs at that rate, in cents: `minutes // 15 * (rate_cents_per_hour // 4)`. With an active
             *     charge, the amount frozen on it; else the amount the invoice preview would freeze now. Shown on every lesson,
             *     billable or not.
             */
            amount_cents: number;
            /**
             * Billable
             * @description Whether the lesson is billed: set by the tick, switched off on a `held` lesson as goodwill or on for a
             *     `cancelled` one; never on a `planned` or `not_held` lesson.
             */
            billable: boolean;
            /**
             * @description `none` for a lesson added by hand; else its appointment: `in_calendar`, `changed` (the maintainer has to look)
             *     or `vanished` (gone from the calendar while the lesson stays).
             */
            calendar_state: components["schemas"]["CalendarState"];
            /**
             * @description The recorded cancellation (`PUT /lessons/{lesson_id}/cancellation`); `null` when none is recorded. A status set
             *     through `PATCH` clears it.
             */
            cancellation: components["schemas"]["LessonCancellation"] | null;
            /**
             * Confirmed At
             * @description When a person first decided the lesson's outcome; `null` while nobody did, or after the lesson returned to
             *     `planned`. An ended lesson without it is "not confirmed yet".
             */
            confirmed_at: string | null;
            /**
             * Created At
             * Format: date-time
             * @description When the lesson was recorded.
             */
            created_at: string;
            /**
             * Ends At
             * Format: date-time
             * @description When the lesson ends: `starts_at` plus `minutes`, in UTC.
             */
            ends_at: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the lesson.
             */
            id: string;
            /**
             * Invoice Id
             * @description ID of the invoice the lesson's active charge is on; `null` while it has no active charge.
             */
            invoice_id: string | null;
            /**
             * Minutes
             * @description The billed duration, a multiple of 15.
             */
            minutes: number;
            /**
             * Note
             * @description Free-text note.
             */
            note: string | null;
            /**
             * Own Rate Cents Per Hour
             * @description The lesson's own rate in cents per hour, or `null` when it has none and takes the student's rate or the default.
             *     This is what `rate_cents_per_hour` of `POST /lessons` and `PATCH /lessons/{lesson_id}` sets: seed an own-rate
             *     input from it.
             */
            own_rate_cents_per_hour: number | null;
            /**
             * Payer Id
             * @description ID of the payer stored when the lesson became billable; `null` on a lesson that is not billable - every
             *     `planned` one included - and on a billable one whose student had several payers.
             */
            payer_id: string | null;
            /**
             * Payer Name
             * @description The stored payer's display name, as the CRM shows it; `null` without a stored payer.
             */
            payer_name: string | null;
            /**
             * Planned Minutes
             * @description The appointment's length in whole minutes as the import last saw it; `null` for a lesson added by hand.
             */
            planned_minutes: number | null;
            /**
             * Planned Starts At
             * @description The appointment's start as the import last saw it, in UTC; `null` for a lesson added by hand.
             */
            planned_starts_at: string | null;
            /**
             * Prepaid Account Id
             * @description ID of the credit account the lesson's active charge is settled to; `null` without one. A charge is on an
             *     invoice or on a credit account, never both: at most one of `invoice_id` and `prepaid_account_id` is set. A
             *     `prepaid` lesson without one waits for `POST /prepaid-accounts/{account_id}/settle`, with its block's
             *     `prepaid_account_id`.
             */
            prepaid_account_id: string | null;
            /**
             * Rate Cents Per Hour
             * @description The rate the lesson is priced at, in cents per hour - a price to show, never to send back as the
             *     `rate_cents_per_hour` of a write, which sets an own rate (see `own_rate_cents_per_hour`). With an active charge,
             *     the rate frozen on it; else its own rate, its student's rate valid on its Berlin day, or the default, as the
             *     invoice preview resolves it now.
             */
            rate_cents_per_hour: number;
            /**
             * @description Where the rate comes from: `lesson` (its own rate), `student` (the student's rate valid on the lesson's Berlin
             *     day) or `default`.
             */
            rate_source: components["schemas"]["RateSource"];
            /**
             * @description The path the lesson takes while it has no active charge, by its stored payer and its day in `Europe/Berlin`:
             *     `prepaid` (the payer's open credit account was opened on or before that day: the lesson is settled to the account,
             *     not invoiced), else `manual` (the payer is billed by hand, so it never reaches a draft), else `invoice` (on an
             *     invoice the knotum API creates in sevDesk; also a lesson without a stored payer). It does not say where a charged
             *     lesson was billed: `invoice_id` or `prepaid_account_id` does.
             */
            route: components["schemas"]["LessonRoute"];
            /**
             * Starts At
             * Format: date-time
             * @description When the lesson starts, in UTC. Lessons are billed by its day in `Europe/Berlin`.
             */
            starts_at: string;
            /**
             * @description `planned` until the maintainer confirms it: `held` (the tick), `cancelled` (late or not attended) or
             *     `not_held` (costs nothing).
             */
            status: components["schemas"]["LessonStatus"];
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
            /**
             * Student Name
             * @description The student's display name, as the CRM shows it.
             */
            student_name: string;
            /**
             * Subject
             * @description The subject as a label (`Mathe`), as the calendar title names it.
             */
            subject: string;
            /**
             * Updated At
             * Format: date-time
             * @description When the lesson last changed.
             */
            updated_at: string;
        };
        /**
         * LessonRoute
         * @description The path a lesson without an active charge takes; a charged lesson's charge says where it was billed.
         * @enum {string}
         */
        LessonRoute: "invoice" | "manual" | "prepaid";
        /**
         * LessonStatus
         * @enum {string}
         */
        LessonStatus: "planned" | "held" | "cancelled" | "not_held";
        /**
         * LessonUpdateRequest
         * @description Body of `PATCH /lessons/{lesson_id}`: only the fields that are sent change; an empty body changes nothing.
         *
         *     Changing `status` sets the default `billable` of the new status: `held` (the tick) makes the lesson billable,
         *     every other status does not. A `billable` sent along wins; `true` is `lesson_not_billable` for a `planned` or
         *     `not_held` lesson. A `status` other than `planned`, or a `billable`, confirms the lesson even when it is the value
         *     the lesson already has - `{"billable": false}` keeps an ended lesson free and confirms it; `planned` takes the
         *     confirmation back. A `status` sent with a new value takes a recorded cancellation back; a `billable` sent alone
         *     keeps it.
         */
        LessonUpdateRequest: {
            /**
             * Billable
             * @description Whether the lesson is billed: `false` on a `held` lesson is goodwill, `true` on a `cancelled` one bills it.
             */
            billable?: boolean;
            /**
             * Minutes
             * @description The duration, a multiple of 15 - corrected when a lesson ran differently.
             * @example 60
             */
            minutes?: number;
            /**
             * Note
             * @description Free-text note; `null` clears it.
             */
            note?: string | null;
            /**
             * Rate Cents Per Hour
             * @description The lesson's own rate in cents per hour, divisible by 4; `null` falls back to the student's rate or the
             *     default. A read's `rate_cents_per_hour` is the resolved price and must not be sent back here - it would freeze the
             *     price as an own rate; seed this field from the read's `own_rate_cents_per_hour`.
             */
            rate_cents_per_hour?: number | null;
            /**
             * Starts At
             * Format: date-time
             * @description When the lesson starts, with its UTC offset, on a whole minute.
             * @example 2026-11-02T16:00:00+01:00
             */
            starts_at?: string;
            /** @description The new status; `held` is the tick. */
            status?: components["schemas"]["LessonStatus"];
            /**
             * Student Id
             * Format: uuid
             * @description ID of another party holding the student role.
             */
            student_id?: string;
            /**
             * Subject
             * @description The subject as a label. Surrounding whitespace is stripped.
             * @example Mathe
             */
            subject?: string;
        };
        /**
         * Mailbox
         * @description A lesson mailbox: the events of its default calendar get their category by the rules.
         */
        Mailbox: {
            /**
             * Active
             * @description Whether the mailbox's events get their category; a mailbox is switched off, never deleted.
             */
            active: boolean;
            /**
             * Address
             * @description The mailbox's e-mail address, as it was added.
             */
            address: string;
            /**
             * Created At
             * Format: date-time
             * @description When the mailbox was added.
             */
            created_at: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the mailbox.
             */
            id: string;
            /**
             * Rules
             * @description The mailbox's own rules, in order, replacing the global ones; `null`: the global rules (`CALENDAR__RULES`);
             *     `[]`: no rule, so nothing is ever set for this mailbox.
             */
            rules: components["schemas"]["CalendarRule"][] | null;
            /**
             * Subscription Expires At
             * @description When the Graph subscription for the mailbox's events ends; `null` while there is none.
             */
            subscription_expires_at: string | null;
            /**
             * Synced At
             * @description When the last sync of the mailbox's calendar ended; `null` before the first.
             */
            synced_at: string | null;
            /**
             * Updated At
             * Format: date-time
             * @description When the mailbox last changed.
             */
            updated_at: string;
        };
        /**
         * MailboxCreateRequest
         * @description Body of `POST /mailboxes`: a lesson mailbox to add, active. Add only a mailbox that exists for lessons:
         *     the knotum API reads its calendar and writes categories there.
         */
        MailboxCreateRequest: {
            /**
             * Address
             * @description The mailbox's e-mail address, in ASCII: a dot-atom local part and a domain of at least two labels. Surrounding
             *     whitespace is stripped; it is stored as given otherwise and compared ignoring case.
             * @example lessons@example.org
             */
            address: string;
            /**
             * Rules
             * @description Rules that replace the global ones for this mailbox, in order; omit it for the global rules. A rule names a
             *     configured category that is not set by hand. `[]` is no rule: nothing is ever set for this mailbox.
             */
            rules?: components["schemas"]["CalendarRule"][] | null;
        };
        /**
         * MailboxUpdateRequest
         * @description Body of `PATCH /mailboxes/{mailbox_id}`: only the fields that are sent change; an empty body changes nothing.
         */
        MailboxUpdateRequest: {
            /**
             * Active
             * @description `false` switches the mailbox off, `true` on again.
             */
            active?: boolean;
            /**
             * Rules
             * @description Rules that replace the global ones, in order; `null` returns to the global rules, and `[]` is no rule: nothing
             *     is ever set for this mailbox.
             */
            rules?: components["schemas"]["CalendarRule"][] | null;
        };
        /**
         * ManualBillingPutRequest
         * @description Body of `PUT /parties/{party_id}/manual-billing`: the whole mark. The same note again changes nothing.
         */
        ManualBillingPutRequest: {
            /**
             * Note
             * @description Free-text note, such as why the payer is billed by hand; leaving it out clears it.
             */
            note?: string | null;
        };
        /**
         * ManualBillingResponse
         * @description A payer billed by hand: their lessons show as "bill manually" and never reach a draft.
         */
        ManualBillingResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the party was marked.
             */
            created_at: string;
            /**
             * Note
             * @description Free-text note.
             */
            note: string | null;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the party.
             */
            party_id: string;
            /**
             * Updated At
             * Format: date-time
             * @description When the note last changed.
             */
            updated_at: string;
        };
        /**
         * MeResponse
         * @description What the calling token says about its bearer.
         */
        MeResponse: {
            /**
             * Client Id
             * @description Client ID of the application client, or for a person the client that logged them in or vouched for them.
             */
            client_id: string | null;
            /**
             * Party Id
             * @description CRM party of that person; `null` for an application principal.
             */
            party_id: string | null;
            /**
             * Principal Type
             * @description Kind of principal the token was issued to: `application` for an application client, `user` for a person.
             */
            principal_type: string;
            /**
             * Roles
             * @description Roles the person holds, sorted - informational, which views to offer; empty for an application principal.
             */
            roles: components["schemas"]["Role"][];
            /**
             * Scopes
             * @description Scopes the token grants, sorted and canonical: an unqualified scope implies its `:own` form.
             */
            scopes: string[];
            /**
             * User Id
             * @description User account of the person the token speaks for; `null` for an application principal.
             */
            user_id: string | null;
        };
        /**
         * NoLessonReason
         * @description Why an occurrence is no lesson: ``calendar_event.reason``.
         * @enum {string}
         */
        NoLessonReason: "all_day" | "tentative" | "phone" | "first_meeting" | "no_title_pattern" | "duration" | "unmatched" | "ambiguous";
        /**
         * Notice
         * @description How early a cancellation came (M12): `late` under 1440 minutes (24 hours) before the start, `in_time` from 1440
         *     on.
         * @enum {string}
         */
        Notice: "late" | "in_time";
        /** Page[ApplicationClientResponse] */
        Page_ApplicationClientResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["ApplicationClientResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[BillableSubject] */
        Page_BillableSubject_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["BillableSubject"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[CalendarAliasResponse] */
        Page_CalendarAliasResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["CalendarAliasResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[CalendarEventResponse] */
        Page_CalendarEventResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["CalendarEventResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[DiscordLink] */
        Page_DiscordLink_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["DiscordLink"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[InvoiceResponse] */
        Page_InvoiceResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["InvoiceResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[LessonResponse] */
        Page_LessonResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["LessonResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[Mailbox] */
        Page_Mailbox_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["Mailbox"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[PartyListItem] */
        Page_PartyListItem_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["PartyListItem"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[PayerBlockResponse] */
        Page_PayerBlockResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["PayerBlockResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[PrepaidAccountResponse] */
        Page_PrepaidAccountResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["PrepaidAccountResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[RateResponse] */
        Page_RateResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["RateResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[RelationResponse] */
        Page_RelationResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["RelationResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[SevdeskPartResponse] */
        Page_SevdeskPartResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["SevdeskPartResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[SubjectPartResponse] */
        Page_SubjectPartResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["SubjectPartResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[SubjectResponse] */
        Page_SubjectResponse_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["SubjectResponse"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[UserAccountListItem] */
        Page_UserAccountListItem_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["UserAccountListItem"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        /** Page[UserSessionListItem] */
        Page_UserSessionListItem_: {
            /**
             * Items
             * @description The items of this page, in the order of the list.
             */
            items: components["schemas"]["UserSessionListItem"][];
            /**
             * Limit
             * @description The page size that was applied.
             */
            limit: number;
            /**
             * Offset
             * @description Number of items skipped before this page.
             */
            offset: number;
            /**
             * Total
             * @description Number of items matching the request across all pages.
             */
            total: number;
        };
        PartyDetail: components["schemas"]["PersonDetail"] | components["schemas"]["CompanyDetail"];
        /**
         * PartyListItem
         * @description A party as it appears in lists and on the other side of a relation.
         */
        PartyListItem: {
            /**
             * Display Name
             * @description First and last name of a person, or the name of a company.
             */
            display_name: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the party.
             */
            id: string;
            /**
             * Roles
             * @description The roles a person holds; always empty for a company.
             */
            roles: components["schemas"]["PartyRole"][];
            /** @description Whether the party is a person or a company. */
            type: components["schemas"]["PartyType"];
            /**
             * Updated At
             * Format: date-time
             * @description When anything in the party last changed - the person or company, a role, a contact info, a relation - or a
             *     party related to it was deleted. The start of the writing transaction: pull as `updated_since` describes.
             */
            updated_at: string;
        };
        /**
         * PartyRelationType
         * @enum {string}
         */
        PartyRelationType: "parent_of" | "tutor_of" | "pays_for";
        /**
         * PartyRole
         * @description A role a person can hold; companies hold none.
         * @enum {string}
         */
        PartyRole: "student" | "tutor";
        /**
         * PartyType
         * @enum {string}
         */
        PartyType: "person" | "company";
        /**
         * PasswordChangeRequest
         * @description Body of `POST /me/password`: the person's current password and the one to replace it.
         */
        PasswordChangeRequest: {
            /**
             * Current Password
             * @description The password the person logs in with now, at most 128 characters. A wrong one counts toward the lock of the
             *     password login; a longer value is no password and only refused.
             * @example correct horse battery staple
             */
            current_password: string;
            /**
             * New Password
             * @description The password to set: 8 to 128 characters, no further rules.
             * @example another horse battery staple
             */
            new_password: string;
        };
        /**
         * PasswordRedeemRequest
         * @description Body of `POST /password/redeem`: a one-time token and the password to set with it.
         */
        PasswordRedeemRequest: {
            /**
             * New Password
             * @description The password to set: 8 to 128 characters, no further rules.
             * @example correct horse battery staple
             */
            new_password: string;
            /**
             * Token
             * @description The invitation or password-reset token the person was given.
             * @example sf_ua_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
             */
            token: string;
        };
        /**
         * PayPalPermission
         * @enum {string}
         */
        PayPalPermission: "allowed" | "blocked";
        /**
         * PayerBlockResponse
         * @description One payer's open lessons on one route - one invoice - or the open lessons of one student without a stored
         *     payer.
         */
        PayerBlockResponse: {
            /**
             * Blockers
             * @description The blockers of the invoice preview that need no sevDesk read, with their lessons: `payer_ambiguous`,
             *     `payer_missing`, `no_sevdesk_contact`, `manual_payer`, `prepaid_payer` or `subject_without_part`.
             */
            blockers: components["schemas"]["PreviewBlockerItem"][];
            /**
             * Deferred Until
             * @description The `until` of the payer's deferral while it is active - also on a `manual` block, which stays `blocked`;
             *     `null` without one, and from its day on.
             */
            deferred_until: string | null;
            /**
             * Lesson Count
             * @description The number of `lesson_ids`.
             */
            lesson_count: number;
            /**
             * Lesson Ids
             * @description IDs of the open lessons, by start: what `GET /billable-lessons?lesson_id=...` reads and
             *     `POST /invoices/preview` previews. A block may hold more than the 100 lessons these take at once: read it in
             *     parts, and bill one of the route `invoice` in parts too, each an invoice of its own.
             */
            lesson_ids: string[];
            /**
             * Next Lesson On
             * @description The day in `Europe/Berlin` of the next `planned` lesson of any of the block's students that has not started;
             *     `null` without one.
             */
            next_lesson_on: string | null;
            /**
             * Payer Id
             * @description ID of the lessons' stored payer; `null` for a block of lessons without one, which is `blocked` with
             *     `payer_missing` until `resolve-payer` stores their payer, and then joins that payer's block.
             */
            payer_id: string | null;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it; `null` without a payer.
             */
            payer_name: string | null;
            /**
             * Prepaid Account Id
             * @description ID of the open credit account a `prepaid` block is settled to; `null` on every other route.
             */
            prepaid_account_id: string | null;
            /**
             * @description How the lessons are billed: `invoice`, `manual` when the payer is billed by hand, or `prepaid` when they lie in
             *     the window of the payer's open credit account.
             */
            route: components["schemas"]["LessonRoute"];
            /**
             * @description `blocked` on route `manual` or `prepaid`, deferred or not; on route `invoice`: `deferred` while the payer's
             *     deferral is active (its blockers are still listed), else `blocked` with a blocker, else `ready`.
             */
            state: components["schemas"]["BlockState"];
            /**
             * Students
             * @description The students of the block's lessons, by name.
             */
            students: components["schemas"]["PayerBlockStudent"][];
            /**
             * Total Cents
             * @description The sum of the lessons' `amount_cents`, as `GET /billable-lessons` prices them.
             */
            total_cents: number;
            /**
             * Until Next Lesson
             * @description The `until` to send to defer the block "until the next lesson": `next_lesson_on`, at the earliest tomorrow -
             *     a `PUT` with it on the day it was read is never refused. `null` without a next lesson or without a payer.
             */
            until_next_lesson: string | null;
            /**
             * Warnings
             * @description The preview's warnings, with their lessons: `payer_changed`.
             */
            warnings: components["schemas"]["PreviewWarningItem"][];
        };
        /**
         * PayerBlockStudent
         * @description A student of a block.
         */
        PayerBlockStudent: {
            /**
             * Id
             * Format: uuid
             * @description ID of the student's party.
             */
            id: string;
            /**
             * Name
             * @description The student's display name, as the CRM shows it.
             */
            name: string;
        };
        /**
         * PayerBlockSummaryResponse
         * @description The numbers above the blocks. Every count counts blocks - one block is one invoice - except
         *     `unconfirmed_count`, which counts lessons.
         */
        PayerBlockSummaryResponse: {
            /**
             * Blocked Count
             * @description The `blocked` blocks.
             */
            blocked_count: number;
            /**
             * Deferred Count
             * @description The `deferred` blocks.
             */
            deferred_count: number;
            /**
             * Deferred Total Cents
             * @description The sum of the `deferred` blocks' `total_cents`.
             */
            deferred_total_cents: number;
            /**
             * Ready Count
             * @description The `ready` blocks: what "Create all" creates.
             */
            ready_count: number;
            /**
             * Ready Total Cents
             * @description The sum of the `ready` blocks' `total_cents`.
             */
            ready_total_cents: number;
            /**
             * Unconfirmed Count
             * @description The lessons not confirmed yet: ended, and nobody decided their outcome (`ended=true&confirmed=false`).
             */
            unconfirmed_count: number;
        };
        /**
         * PaymentRequest
         * @description The payment state of one invoice - nothing about the person it is for: no name, contact or customer number.
         */
        PaymentRequest: {
            /**
             * Invoice Number
             * @description The invoice's number, as asked.
             */
            invoice_number: string;
            /**
             * Open Amount Cents
             * @description What is left to pay, in cents: the gross sum minus what is paid; `0` once `paid`. A partly paid invoice whose
             *     payments already reach its gross sum can still be `open` with `0` until sevDesk marks it paid: treat `0` as
             *     paid.
             */
            open_amount_cents: number;
            /** @description Whether the invoice may be paid by PayPal: `blocked` for the customers who may only pay by transfer. */
            paypal: components["schemas"]["PayPalPermission"];
            /** @description `open` - sent or partly paid - or `paid`. */
            state: components["schemas"]["PaymentState"];
        };
        /**
         * PaymentState
         * @enum {string}
         */
        PaymentState: "open" | "paid";
        /**
         * PersonCreateRequest
         * @description Body of `POST /persons`.
         */
        PersonCreateRequest: {
            /**
             * Contact Infos
             * @description Contact infos to create with the person. The same `type` and `value` must not appear twice.
             * @example [
             *       {
             *         "label": "private",
             *         "type": "email",
             *         "value": "max.mustermann@example.com"
             *       }
             *     ]
             */
            contact_infos?: components["schemas"]["ContactInfoCreateRequest"][];
            /**
             * Firstname
             * @description First name. Surrounding whitespace is stripped.
             * @example Max
             */
            firstname: string;
            /**
             * Lastname
             * @description Last name. Surrounding whitespace is stripped.
             * @example Mustermann
             */
            lastname: string;
            /**
             * @description Give the person the student role right away. Omit it or send `null` for none.
             * @example {
             *       "preferred_meeting_tool": "discord",
             *       "subject_ids": [
             *         1,
             *         2
             *       ]
             *     }
             */
            student?: components["schemas"]["StudentRoleRequest"] | null;
            /**
             * @description Give the person the tutor role right away. Omit it or send `null` for none.
             * @example null
             */
            tutor?: components["schemas"]["TutorRoleRequest"] | null;
        };
        /**
         * PersonDetail
         * @description A party of type `person` with everything that belongs to it.
         */
        PersonDetail: {
            /**
             * Contact Infos
             * @description Contact infos of the party, ordered by type and value.
             */
            contact_infos: components["schemas"]["ContactInfoResponse"][];
            /**
             * Created At
             * Format: date-time
             * @description When the party was created.
             */
            created_at: string;
            /**
             * Display Name
             * @description First and last name.
             */
            display_name: string;
            /**
             * Firstname
             * @description First name of the person.
             */
            firstname: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the party.
             */
            id: string;
            /**
             * Lastname
             * @description Last name of the person.
             */
            lastname: string;
            /** @description The student role, or `null` if the person is not a student. */
            student: components["schemas"]["StudentRole"] | null;
            /** @description The tutor role, or `null` if the person is not a tutor. */
            tutor: components["schemas"]["TutorRole"] | null;
            /**
             * @description Discriminator: always `person`. (enum property replaced by openapi-typescript)
             * @enum {string}
             */
            type: "person";
            /**
             * Updated At
             * Format: date-time
             * @description When anything in the party - the person, a role, a contact info, a relation - last changed.
             */
            updated_at: string;
        };
        /**
         * PersonUpdateRequest
         * @description Body of `PATCH /persons/{party_id}`: only the fields that are sent change.
         */
        PersonUpdateRequest: {
            /**
             * Firstname
             * @description New first name. Surrounding whitespace is stripped.
             */
            firstname?: string;
            /**
             * Lastname
             * @description New last name. Surrounding whitespace is stripped.
             */
            lastname?: string;
        };
        /**
         * PlannedDraftResponse
         * @description What a create in `dry_run` answers: the draft it would have created, with nothing stored and nothing sent.
         */
        PlannedDraftResponse: {
            /**
             * Fingerprint
             * @description The fingerprint the create compared.
             */
            fingerprint: string;
            /** @description The planned invoice. */
            invoice: components["schemas"]["PlannedInvoiceResponse"];
            /**
             * Lesson Ids
             * @description IDs of the selection, by start.
             */
            lesson_ids: string[];
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer, the invoice's recipient.
             */
            payer_id: string;
            /** @description The `saveInvoice` request it would have sent. */
            request: components["schemas"]["PlannedRequestResponse"];
        };
        /**
         * PlannedInvoiceResponse
         * @description The invoice a create would send, texts as sevDesk receives them: sevDesk fills its `[%...%]` placeholders
         *     when it renders.
         */
        PlannedInvoiceResponse: {
            /**
             * Delivery From
             * Format: date
             * @description The first lesson's Berlin day.
             */
            delivery_from: string;
            /**
             * Delivery Until
             * @description The last lesson's Berlin day; `null` when every lesson falls on `delivery_from`.
             */
            delivery_until: string | null;
            /**
             * Foot Text
             * @description The text below the positions: the payment request with due date and invoice number, as HTML.
             */
            foot_text: string;
            /**
             * Head Text
             * @description The text above the positions: the salutation and the thanks, as HTML.
             */
            head_text: string;
            /**
             * Header
             * @description The document title.
             */
            header: string;
            /**
             * Invoice Date
             * Format: date
             * @description The Berlin day of the preview: a create on another day plans another invoice.
             */
            invoice_date: string;
            /**
             * Positions
             * @description One per lesson, by start.
             */
            positions: components["schemas"]["PlannedPositionResponse"][];
            /**
             * Tax Text
             * @description The section 19 line sevDesk requires with tax rule 11.
             */
            tax_text: string;
            /**
             * Time To Pay Days
             * @description The payment term in days.
             */
            time_to_pay_days: number;
            /**
             * Total Cents
             * @description The sum of the positions' amounts, in cents.
             */
            total_cents: number;
        };
        /**
         * PlannedPositionResponse
         * @description One lesson's position as it would be sent, its rate frozen.
         */
        PlannedPositionResponse: {
            /**
             * Amount Cents
             * @description The position's amount in cents: `minutes // 15 * (rate_cents_per_hour // 4)`.
             */
            amount_cents: number;
            /**
             * Description
             * @description The position's text: the lesson's Berlin day and time, with the child's first name when the invoice holds
             *     several children.
             */
            description: string;
            /**
             * Lesson Id
             * Format: uuid
             * @description ID of the lesson.
             */
            lesson_id: string;
            /**
             * Minutes
             * @description The billed duration.
             */
            minutes: number;
            /**
             * Part Name
             * @description The position's name: the sevDesk part's name for the subject, as sevDesk holds it now.
             */
            part_name: string;
            /**
             * Quantity
             * @description Hours as an exact decimal string (`1`, `0.75`, `1.5`): `minutes` / 60.
             */
            quantity: string;
            /**
             * Rate Cents Per Hour
             * @description The rate frozen on the position, in cents per hour.
             */
            rate_cents_per_hour: number;
            /**
             * @description Where the rate comes from: `lesson` (its own rate), `student` (the student's rate valid on the lesson's Berlin
             *     day) or `default`.
             */
            rate_source: components["schemas"]["RateSource"];
            /**
             * Student Id
             * Format: uuid
             * @description ID of the lesson's student.
             */
            student_id: string;
        };
        /**
         * PlannedRequestResponse
         * @description A request to sevDesk that was planned and not sent.
         */
        PlannedRequestResponse: {
            /**
             * Body
             * @description The JSON body it would have carried: the invoice with its positions, as sevDesk receives it.
             */
            body: {
                [key: string]: unknown;
            };
            /**
             * Method
             * @description The HTTP method: `POST`.
             */
            method: string;
            /**
             * Url
             * @description The URL it would have gone to: sevDesk's `saveInvoice`.
             */
            url: string;
        };
        /**
         * PlannedTopupDraftResponse
         * @description What a top-up's create in `dry_run` answers: the draft it would have created, nothing stored or sent.
         */
        PlannedTopupDraftResponse: {
            /**
             * Account Id
             * Format: uuid
             * @description ID of the credit account.
             */
            account_id: string;
            /**
             * Fingerprint
             * @description The fingerprint the create compared.
             */
            fingerprint: string;
            /** @description The planned top-up. */
            invoice: components["schemas"]["PlannedTopupResponse"];
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer, the invoice's recipient.
             */
            payer_id: string;
            /** @description The `saveInvoice` request it would have sent. */
            request: components["schemas"]["PlannedRequestResponse"];
        };
        /**
         * PlannedTopupPositionResponse
         * @description One child's and subject's position of a planned top-up, its rate frozen; it carries no date.
         */
        PlannedTopupPositionResponse: {
            /**
             * Amount Cents
             * @description The position's amount in cents: `minutes // 15 * (rate_cents_per_hour // 4)`.
             */
            amount_cents: number;
            /**
             * Description
             * @description The position's text: the prepayment, with the child's first name when the top-up holds several children.
             */
            description: string;
            /**
             * Minutes
             * @description The minutes bought.
             */
            minutes: number;
            /**
             * Part Name
             * @description The position's name: the sevDesk part's name for the subject, as sevDesk holds it now.
             */
            part_name: string;
            /**
             * Quantity
             * @description Hours as an exact decimal string (`3`, `1.25`): `minutes` / 60.
             */
            quantity: string;
            /**
             * Rate Cents Per Hour
             * @description The child's rate on the draft's Berlin day, frozen on the position, in cents per hour.
             */
            rate_cents_per_hour: number;
            /** @description Where the rate comes from: `student` (the child's rate valid on the draft's Berlin day) or `default`. */
            rate_source: components["schemas"]["RateSource"];
            /**
             * Student Id
             * Format: uuid
             * @description ID of the child.
             */
            student_id: string;
            /**
             * Subject
             * @description The subject's label as requested.
             */
            subject: string;
        };
        /**
         * PlannedTopupResponse
         * @description The top-up invoice a create would send, texts as sevDesk receives them.
         */
        PlannedTopupResponse: {
            /**
             * Delivery From
             * Format: date
             * @description The day of the draft, as `invoice_date`.
             */
            delivery_from: string;
            /**
             * Delivery Until
             * @description Always `null`: a top-up has no delivery range.
             */
            delivery_until: null;
            /**
             * Foot Text
             * @description The text below the positions: the payment request with due date and invoice number, as HTML.
             */
            foot_text: string;
            /**
             * Head Text
             * @description The text above the positions, as HTML.
             */
            head_text: string;
            /**
             * Header
             * @description The document title.
             */
            header: string;
            /**
             * Invoice Date
             * Format: date
             * @description The Berlin day of the preview: a create on another day plans another top-up.
             */
            invoice_date: string;
            /**
             * Positions
             * @description One per child and subject: by the child's first name, then the subject.
             */
            positions: components["schemas"]["PlannedTopupPositionResponse"][];
            /**
             * Tax Text
             * @description The section 19 line sevDesk requires with tax rule 11.
             */
            tax_text: string;
            /**
             * Time To Pay Days
             * @description The payment term in days.
             */
            time_to_pay_days: number;
            /**
             * Total Cents
             * @description The sum of the positions' amounts, in cents.
             */
            total_cents: number;
        };
        /**
         * PreferredMeetingTool
         * @enum {string}
         */
        PreferredMeetingTool: "discord" | "in_person" | "microsoft_teams" | "phone";
        /**
         * PrepaidAccountCreateRequest
         * @description Body of `POST /prepaid-accounts`: a credit account for a payer, from a day on. It starts at balance 0 - nothing
         *     is carried over from before.
         */
        PrepaidAccountCreateRequest: {
            /**
             * Default Topup Cents
             * @description The family's usual top-up in cents, 1 to 500000; leaving it out takes 10000 (100 EUR).
             */
            default_topup_cents?: number | null;
            /**
             * Note
             * @description Free-text note.
             */
            note?: string | null;
            /**
             * Opened On
             * Format: date
             * @description The first day in `Europe/Berlin` whose lessons are settled to the account: on or after the day the payer's last
             *     account closed.
             */
            opened_on: string;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer's party: a person or a company. Its account covers every student it pays for.
             */
            payer_id: string;
        };
        /**
         * PrepaidAccountResponse
         * @description A payer's credit account: credit is money, not hours. Its window is `[opened_on, closed_on)`; while it is open,
         *     a ticked lesson of the payer on or after `opened_on` is charged to it, not invoiced.
         */
        PrepaidAccountResponse: {
            /**
             * Balance Cents
             * @description The balance in cents, computed at the request and never stored: the account's credits that count (top-ups and
             *     adjustments not voided) minus its lessons' active charges. It may be negative: a tick is never refused for lack of
             *     credit.
             */
            balance_cents: number;
            /**
             * Closed On
             * @description The first day in `Europe/Berlin` after the window; `null` while the account is open.
             */
            closed_on: string | null;
            /**
             * Default Topup Cents
             * @description The family's usual top-up in cents.
             */
            default_topup_cents: number;
            /**
             * Hours Left
             * @description The balance in hours at the rate `low_credit` uses, as an exact decimal string (`2`, `0.75`, `0`): whole
             *     quarter hours rounded down, so it never shows more than the balance pays. `null` when the balance is negative - the
             *     debt is `balance_cents`, in euros - or when that rate is 0. Computed at the request, never stored; `balance_cents`
             *     stays the account's money. A closed account shows `0` (`null` at a rate of 0): it closed at balance 0.
             *     `low_credit` compares the balance, not these hours, so `1` can come with `low_credit` false.
             */
            hours_left: string | null;
            /**
             * Id
             * Format: uuid
             * @description ID of the credit account.
             */
            id: string;
            /**
             * Low Credit
             * @description The hint to remind the family of a top-up: the balance is one hour or less at the highest rate valid today in
             *     `Europe/Berlin` among `students` (the default rate for a student without one, and without students). Never while a
             *     top-up is pending, never on a closed account. No threshold is stored.
             */
            low_credit: boolean;
            /**
             * Note
             * @description Free-text note.
             */
            note: string | null;
            /**
             * Opened On
             * Format: date
             * @description The first day in `Europe/Berlin` of the window.
             */
            opened_on: string;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer's party.
             */
            payer_id: string;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it.
             */
            payer_name: string;
            /**
             * Students
             * @description Every student whose payer the CRM resolves to the account's payer now, by name, then id: the children a
             *     top-up of the account accepts. A student with a second payer is not listed.
             */
            students: components["schemas"]["PrepaidAccountStudent"][];
            /**
             * Topup Pending
             * @description A top-up of the account carries no credit yet: one in state `pending`, `created` or `unknown`. Its credit is
             *     posted by the refresh that first reads it issued with a sum; one that waits for `accept-sevdesk-amount` instead is
             *     not counted here.
             */
            topup_pending: boolean;
        };
        /**
         * PrepaidAccountStudent
         * @description A student whose lessons the account's payer pays for.
         */
        PrepaidAccountStudent: {
            /**
             * Id
             * Format: uuid
             * @description ID of the student's party.
             */
            id: string;
            /**
             * Name
             * @description The student's display name, as the CRM shows it.
             */
            name: string;
        };
        /**
         * PrepaidAccountUpdateRequest
         * @description Body of `PATCH /prepaid-accounts/{account_id}`: only the fields that are sent change; an empty body changes
         *     nothing. The window does not change here.
         */
        PrepaidAccountUpdateRequest: {
            /**
             * Default Topup Cents
             * @description The family's usual top-up in cents, 1 to 500000.
             * @example 10000
             */
            default_topup_cents?: number;
            /**
             * Note
             * @description Free-text note; `null` clears it.
             */
            note?: string | null;
        };
        /**
         * PrepaidAdjustmentRequest
         * @description Body of `POST /prepaid-accounts/{account_id}/entries`: an adjustment, the one way to correct a balance by hand.
         *     A top-up invoice written by hand in sevDesk is entered as an adjustment that names it in the note.
         */
        PrepaidAdjustmentRequest: {
            /**
             * Amount Cents
             * @description The correction in cents, with its sign: positive credits the account, negative debits it; never 0.
             * @example -1500
             */
            amount_cents: number;
            /**
             * Effective On
             * @description The day in `Europe/Berlin` the adjustment counts from, which places it in the statement; leaving it out takes
             *     today.
             */
            effective_on?: string | null;
            /**
             * Note
             * @description Why the balance is corrected; mandatory.
             */
            note: string;
        };
        /**
         * PrepaidEntryKind
         * @description What a credit entry is (billing spec, PD12).
         * @enum {string}
         */
        PrepaidEntryKind: "topup" | "adjustment";
        /**
         * PrepaidEntryResponse
         * @description A credit entry of an account: a top-up's credit or an adjustment. It is never deleted; a void stops it
         *     counting and the row stays.
         */
        PrepaidEntryResponse: {
            /**
             * Account Id
             * Format: uuid
             * @description ID of its credit account.
             */
            account_id: string;
            /**
             * Amount Cents
             * @description The credit in cents: above 0 for a top-up, either sign for an adjustment.
             */
            amount_cents: number;
            /**
             * Created At
             * Format: date-time
             * @description When the entry was posted.
             */
            created_at: string;
            /**
             * Effective On
             * Format: date
             * @description The day in `Europe/Berlin` the entry counts from.
             */
            effective_on: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the credit entry.
             */
            id: string;
            /**
             * Invoice Id
             * @description The top-up invoice; `null` for an adjustment.
             */
            invoice_id: string | null;
            /** @description `topup`: the credit of a top-up invoice; `adjustment`: a correction by hand with its note. */
            kind: components["schemas"]["PrepaidEntryKind"];
            /**
             * Note
             * @description An adjustment's note.
             */
            note: string | null;
            /**
             * Void Reason
             * @description Why it was voided.
             */
            void_reason: string | null;
            /**
             * Voided At
             * @description When the entry stopped counting; `null` while it counts.
             */
            voided_at: string | null;
        };
        /**
         * PrepaidEntryVoidRequest
         * @description Body of `POST /prepaid-accounts/{account_id}/entries/{entry_id}/void`.
         */
        PrepaidEntryVoidRequest: {
            /**
             * Reason
             * @description Why the adjustment is voided; stored on it and shown with the voided rows of the statement.
             */
            reason: string;
        };
        /**
         * PrepaidSettlementResponse
         * @description A credit account after a write that charges lessons to it - opening it, or settling it - with the lessons that
         *     write charged.
         */
        PrepaidSettlementResponse: {
            /**
             * Balance Cents
             * @description The balance in cents, computed at the request and never stored: the account's credits that count (top-ups and
             *     adjustments not voided) minus its lessons' active charges. It may be negative: a tick is never refused for lack of
             *     credit.
             */
            balance_cents: number;
            /**
             * Charged Lesson Ids
             * @description IDs of the lessons this request charged to the account, by start: lessons in its window that were ticked and
             *     had no active charge. Empty when there were none; a second request charges none.
             */
            charged_lesson_ids: string[];
            /**
             * Closed On
             * @description The first day in `Europe/Berlin` after the window; `null` while the account is open.
             */
            closed_on: string | null;
            /**
             * Default Topup Cents
             * @description The family's usual top-up in cents.
             */
            default_topup_cents: number;
            /**
             * Hours Left
             * @description The balance in hours at the rate `low_credit` uses, as an exact decimal string (`2`, `0.75`, `0`): whole
             *     quarter hours rounded down, so it never shows more than the balance pays. `null` when the balance is negative - the
             *     debt is `balance_cents`, in euros - or when that rate is 0. Computed at the request, never stored; `balance_cents`
             *     stays the account's money. A closed account shows `0` (`null` at a rate of 0): it closed at balance 0.
             *     `low_credit` compares the balance, not these hours, so `1` can come with `low_credit` false.
             */
            hours_left: string | null;
            /**
             * Id
             * Format: uuid
             * @description ID of the credit account.
             */
            id: string;
            /**
             * Low Credit
             * @description The hint to remind the family of a top-up: the balance is one hour or less at the highest rate valid today in
             *     `Europe/Berlin` among `students` (the default rate for a student without one, and without students). Never while a
             *     top-up is pending, never on a closed account. No threshold is stored.
             */
            low_credit: boolean;
            /**
             * Note
             * @description Free-text note.
             */
            note: string | null;
            /**
             * Opened On
             * Format: date
             * @description The first day in `Europe/Berlin` of the window.
             */
            opened_on: string;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the payer's party.
             */
            payer_id: string;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it.
             */
            payer_name: string;
            /**
             * Students
             * @description Every student whose payer the CRM resolves to the account's payer now, by name, then id: the children a
             *     top-up of the account accepts. A student with a second payer is not listed.
             */
            students: components["schemas"]["PrepaidAccountStudent"][];
            /**
             * Topup Pending
             * @description A top-up of the account carries no credit yet: one in state `pending`, `created` or `unknown`. Its credit is
             *     posted by the refresh that first reads it issued with a sum; one that waits for `accept-sevdesk-amount` instead is
             *     not counted here.
             */
            topup_pending: boolean;
        };
        /**
         * PrepaidStatementChild
         * @description One child's lessons in a section: the active charges only.
         */
        PrepaidStatementChild: {
            /**
             * Amount Cents
             * @description What they cost, in cents (positive).
             */
            amount_cents: number;
            /**
             * Lesson Count
             * @description How many lessons were charged.
             */
            lesson_count: number;
            /**
             * Minutes
             * @description Their minutes.
             */
            minutes: number;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
            /**
             * Student Name
             * @description The student's display name, as the CRM shows it.
             */
            student_name: string;
        };
        /**
         * PrepaidStatementResponse
         * @description A credit account's statement: its rows with a running balance, in sections started by each top-up. Computed at
         *     the request; nothing of it is stored.
         */
        PrepaidStatementResponse: {
            /**
             * Account Id
             * Format: uuid
             * @description ID of the credit account.
             */
            account_id: string;
            /**
             * Balance Cents
             * @description The balance after the last row: the account's balance, as its read shows it.
             */
            balance_cents: number;
            /**
             * Sections
             * @description Oldest first; empty for an account without rows.
             */
            sections: components["schemas"]["PrepaidStatementSection"][];
        };
        /**
         * PrepaidStatementRow
         * @description One row of a statement: a credit entry or a lesson's charge, with the balance after it.
         */
        PrepaidStatementRow: {
            /**
             * Amount Cents
             * @description Signed: a credit entry's amount as posted, a lesson's charge negated.
             */
            amount_cents: number;
            /**
             * Balance Cents
             * @description The running balance after the row. A voided row counts nothing: its balance is the one before it.
             */
            balance_cents: number;
            /**
             * Created At
             * Format: date-time
             * @description When the row was posted; it orders the rows of one day after their kind.
             */
            created_at: string;
            /**
             * Day
             * Format: date
             * @description The day in `Europe/Berlin` that places the row: an entry's `effective_on`, a lesson's day. A voided lesson
             *     row takes its lesson's current day, start and subject: a charge stores none; it counts nothing.
             */
            day: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the credit entry, or of the lesson's charge. An adjustment's is the `entry_id` its void takes.
             */
            id: string;
            /**
             * @description A top-up's payment badge: its invoice's `display_state` today in `Europe/Berlin` - `paid` (sevDesk's status
             *     1000) and `partly_paid` (750) among them; `null` for an adjustment and a lesson.
             */
            invoice_display_state: components["schemas"]["DisplayState"] | null;
            /**
             * Invoice Id
             * @description A top-up's invoice.
             */
            invoice_id: string | null;
            /**
             * Invoice Number
             * @description A top-up's sevDesk invoice number, once sevDesk gave it one.
             */
            invoice_number: string | null;
            /** @description `topup`, `adjustment` or `lesson`. */
            kind: components["schemas"]["StatementRowKind"];
            /**
             * Lesson Id
             * @description A lesson row's lesson.
             */
            lesson_id: string | null;
            /**
             * Minutes
             * @description The minutes charged.
             */
            minutes: number | null;
            /**
             * Note
             * @description An adjustment's note.
             */
            note: string | null;
            /**
             * Rate Cents Per Hour
             * @description The rate charged, frozen at the charge.
             */
            rate_cents_per_hour: number | null;
            /**
             * Starts At
             * @description When the lesson starts.
             */
            starts_at: string | null;
            /**
             * Student Id
             * @description A lesson row's student, as charged.
             */
            student_id: string | null;
            /**
             * Student Name
             * @description The student's display name, as the CRM shows it.
             */
            student_name: string | null;
            /**
             * Subject
             * @description A lesson row's subject label.
             */
            subject: string | null;
            /**
             * Unpaid Over 14 Days
             * @description A top-up still owed more than 14 days after its invoice date; `false` for any other row.
             */
            unpaid_over_14_days: boolean;
            /**
             * Void Reason
             * @description Why it was voided.
             */
            void_reason: string | null;
            /**
             * Voided At
             * @description When the row stopped counting; `null` while it counts. Voided rows show only with `include_voided`.
             */
            voided_at: string | null;
        };
        /**
         * PrepaidStatementSection
         * @description A section of a statement: started by a top-up, or the rows before the first one.
         */
        PrepaidStatementSection: {
            /**
             * Carry Over Cents
             * @description The balance before the section: the remainder of the one before, negative included; 0 for the first.
             */
            carry_over_cents: number;
            /**
             * Children
             * @description The lessons per child in this section, by name: the same with and without voided rows.
             */
            children: components["schemas"]["PrepaidStatementChild"][];
            /**
             * Remainder Cents
             * @description The balance after the section's last row: the next section's carry-over.
             */
            remainder_cents: number;
            /**
             * Rows
             * @description The section's other rows: by day, credits before lessons on the same day, then by when they were posted. The
             *     first section's may begin with voided rows that come before its top-up.
             */
            rows: components["schemas"]["PrepaidStatementRow"][];
            /**
             * @description The top-up that starts the section; `null` for the rows before the first top-up when one of them is active. A
             *     voided top-up starts no section.
             */
            topup: components["schemas"]["PrepaidStatementRow"] | null;
        };
        /**
         * PreviewBlocker
         * @description The closed list of what stops a selection from becoming an invoice; reported all at once, in this order.
         * @enum {string}
         */
        PreviewBlocker: "lesson_not_open" | "lesson_not_ended" | "payer_ambiguous" | "payer_missing" | "no_sevdesk_contact" | "manual_payer" | "prepaid_payer" | "subject_without_part";
        /**
         * PreviewBlockerItem
         * @description A blocker of the closed list, with the lessons it concerns.
         */
        PreviewBlockerItem: {
            /**
             * @description `lesson_not_open` (not billable, or charged already), `lesson_not_ended`, `payer_ambiguous` (the student has
             *     several payers in the CRM), `payer_missing` (billable without a stored payer: `resolve-payer`),
             *     `no_sevdesk_contact`, `manual_payer` (billed by hand), `prepaid_payer` (a credit account's lesson, settled to it) or
             *     `subject_without_part` (no sevDesk part for the subject).
             */
            code: components["schemas"]["PreviewBlocker"];
            /**
             * Lesson Ids
             * @description IDs of the lessons of the selection it concerns, by start.
             */
            lesson_ids: string[];
        };
        /**
         * PreviewWarning
         * @description The closed list of what the maintainer should see before creating; a warning blocks nothing.
         * @enum {string}
         */
        PreviewWarning: "payer_changed";
        /**
         * PreviewWarningItem
         * @description A warning of the closed list, with the lessons it concerns; it blocks nothing.
         */
        PreviewWarningItem: {
            /**
             * @description `payer_changed`: the payer stored on the lesson is not the one the CRM resolves now. Creating keeps the stored
             *     payer; `POST /lessons/{lesson_id}/resolve-payer` takes the CRM's, and a new preview shows it.
             */
            code: components["schemas"]["PreviewWarning"];
            /**
             * Lesson Ids
             * @description IDs of the lessons of the selection it concerns, by start.
             */
            lesson_ids: string[];
        };
        /**
         * RatePutRequest
         * @description Body of `PUT /students/{party_id}/rates/{valid_from}`: the whole rate of that day.
         *
         *     It replaces amount and note of a rate already set for the day; the same values again change nothing.
         */
        RatePutRequest: {
            /**
             * Cents Per Hour
             * @description The rate in cents per hour: 0 or more, divisible by 4.
             * @example 3000
             */
            cents_per_hour: number;
            /**
             * Note
             * @description Free-text note; leaving it out clears it.
             */
            note?: string | null;
        };
        /**
         * RateResponse
         * @description A student's own rate from a day on; it holds until the day of the next one.
         */
        RateResponse: {
            /**
             * Cents Per Hour
             * @description The rate in cents per hour, divisible by 4. 45 and 90 minutes are priced linearly.
             */
            cents_per_hour: number;
            /**
             * Created At
             * Format: date-time
             * @description When the rate was first set.
             */
            created_at: string;
            /**
             * Note
             * @description Free-text note.
             */
            note: string | null;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
            /**
             * Updated At
             * Format: date-time
             * @description When amount or note last changed.
             */
            updated_at: string;
            /**
             * Valid From
             * Format: date
             * @description The day the rate takes effect.
             */
            valid_from: string;
        };
        /**
         * RateSource
         * @description Where a lesson's rate comes from (billing spec, "Pricing, charges and invoices": ``resolve_rate``).
         * @enum {string}
         */
        RateSource: "default" | "student" | "lesson";
        /**
         * ReconcileCandidateResponse
         * @description A sevDesk draft a reconcile considered, as sevDesk lists it.
         */
        ReconcileCandidateResponse: {
            /**
             * Sevdesk Created At
             * @description When sevDesk created it; `null` when sevDesk reports no time.
             */
            sevdesk_created_at: string | null;
            /**
             * Sevdesk Invoice Id
             * @description sevDesk's id of the draft, for the link into sevDesk.
             */
            sevdesk_invoice_id: string;
            /**
             * Sevdesk Number
             * @description sevDesk's invoice number; `null` when it has none.
             */
            sevdesk_number: string | null;
            /**
             * Sevdesk Total Cents
             * @description Its gross sum (`sumGross`), in cents; `null` when sevDesk reports none.
             */
            sevdesk_total_cents: number | null;
        };
        /**
         * RefreshTokenRevokeRequest
         * @description Body of `POST /revoke`: the refresh token of the session to end.
         */
        RefreshTokenRevokeRequest: {
            /**
             * Refresh Token
             * @description A refresh token of the session - the current one or the one it replaced. A token of another client's
             *     session, or one the knotum API does not know, ends nothing and is answered the same.
             * @example sf_rt_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
             */
            refresh_token: string;
        };
        /**
         * RelationDirection
         * @description A relation seen from one of its two parties: that party is the ``from`` side, or the ``to`` side.
         * @enum {string}
         */
        RelationDirection: "outgoing" | "incoming";
        /**
         * RelationResponse
         * @description A relation, seen from the party in the path.
         */
        RelationResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the relation was created.
             */
            created_at: string;
            /** @description `outgoing` if the party in the path is the one the relation starts at, `incoming` if it points to it. */
            direction: components["schemas"]["RelationDirection"];
            /** @description The party on the other side of the relation. */
            party: components["schemas"]["PartyListItem"];
            /** @description Type of the relation. */
            type: components["schemas"]["PartyRelationType"];
        };
        /**
         * Role
         * @description A view a user account holds; an account can hold several.
         *
         *     ``student``, ``tutor`` and ``guardian`` follow from the CRM, ``admin`` is assigned to the account.
         * @enum {string}
         */
        Role: "student" | "tutor" | "guardian" | "admin";
        /**
         * SevdeskContactPutRequest
         * @description Body of `PUT /parties/{party_id}/sevdesk-contact`: the contact the party's invoices go to.
         */
        SevdeskContactPutRequest: {
            /**
             * Sevdesk Contact Id
             * @description ID of the contact in sevDesk: a positive integer without leading zeros. It is stored as given; nothing is
             *     looked up in sevDesk.
             * @example 1234567
             */
            sevdesk_contact_id: string;
        };
        /**
         * SevdeskContactResponse
         * @description The link between a party and its sevDesk contact.
         */
        SevdeskContactResponse: {
            /**
             * Created At
             * Format: date-time
             * @description When the link was made.
             */
            created_at: string;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the party.
             */
            party_id: string;
            /**
             * Sevdesk Contact Id
             * @description ID of the contact in sevDesk.
             */
            sevdesk_contact_id: string;
        };
        /**
         * SevdeskPartResponse
         * @description A part of the configured sevDesk account.
         */
        SevdeskPartResponse: {
            /**
             * Id
             * @description ID of the part in sevDesk.
             */
            id: string;
            /**
             * Name
             * @description The part's name in sevDesk, which an invoice position shows.
             */
            name: string;
        };
        /**
         * StatementRowKind
         * @enum {string}
         */
        StatementRowKind: "topup" | "adjustment" | "lesson";
        /**
         * StudentPayerResponse
         * @description Who pays for a student's lessons: what a lesson that becomes billable now stores (PD1).
         */
        StudentPayerResponse: {
            /**
             * Ambiguous
             * @description Whether several parties pay for the student: a lesson that becomes billable then stores no payer, and the
             *     CRM's `pays_for` relations are corrected first.
             */
            ambiguous: boolean;
            /**
             * Manual Billing
             * @description Whether the payer is billed by hand: their lessons never reach a draft. `false` while ambiguous.
             */
            manual_billing: boolean;
            /**
             * Payer Id
             * @description The party that pays: the one party with a `pays_for` relation to the student - a person or a company - or the
             *     student itself when none has. `null` when several have.
             */
            payer_id: string | null;
            /**
             * Sevdesk Contact Linked
             * @description Whether the payer has a sevDesk contact; without one there is no invoice draft. `false` while ambiguous.
             */
            sevdesk_contact_linked: boolean;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the student's party.
             */
            student_id: string;
        };
        /**
         * StudentRole
         * @description The student role of a person.
         */
        StudentRole: {
            /** @description How the student prefers to meet their tutor. */
            preferred_meeting_tool: components["schemas"]["PreferredMeetingTool"];
            /**
             * Subjects
             * @description The subjects the student takes lessons in, ordered by title.
             */
            subjects: components["schemas"]["SubjectResponse"][];
        };
        /**
         * StudentRoleRequest
         * @description Body of `PUT /persons/{party_id}/student`, and the `student` of `POST /persons`.
         */
        StudentRoleRequest: {
            /**
             * @description How the student prefers to meet their tutor.
             * @example discord
             */
            preferred_meeting_tool: components["schemas"]["PreferredMeetingTool"];
            /**
             * Subject Ids
             * @description IDs of the subjects the student takes lessons in. Replaces the whole set; duplicates collapse.
             * @example [
             *       1,
             *       2
             *     ]
             */
            subject_ids?: number[];
        };
        /**
         * SubjectCreateRequest
         * @description Body of `POST /subjects`.
         */
        SubjectCreateRequest: {
            /**
             * Title
             * @description Title of the subject. Surrounding whitespace is stripped; must be unique regardless of case.
             * @example Mathematics
             */
            title: string;
        };
        /**
         * SubjectPartRequest
         * @description The sevDesk part to bill a subject as.
         */
        SubjectPartRequest: {
            /**
             * Expected Part Id
             * @description The `part_id` the caller read for the subject, `null` for none: another link by now is a conflict.
             */
            expected_part_id: string | null;
            /**
             * Part Id
             * @description ID of the part in sevDesk, as `GET /sevdesk-parts` lists it.
             * @example 1234567
             */
            part_id: string;
        };
        /**
         * SubjectPartResponse
         * @description A CRM subject and the sevDesk part it is billed as.
         */
        SubjectPartResponse: {
            /**
             * Part Id
             * @description ID of the part in the configured sevDesk account; `null` while the subject is not linked.
             */
            part_id: string | null;
            /**
             * Subject Id
             * @description ID of the subject in the CRM.
             */
            subject_id: number;
            /**
             * Title
             * @description The subject's title: the label its lessons carry (`Mathe`).
             */
            title: string;
        };
        /**
         * SubjectResponse
         * @description A subject students learn and tutors teach.
         */
        SubjectResponse: {
            /**
             * Id
             * @description ID of the subject.
             */
            id: number;
            /**
             * Title
             * @description Title of the subject, unique regardless of case.
             */
            title: string;
        };
        /**
         * SubjectUpdateRequest
         * @description Body of `PATCH /subjects/{subject_id}`: only the fields that are sent change.
         */
        SubjectUpdateRequest: {
            /**
             * Title
             * @description New title of the subject. Surrounding whitespace is stripped; must be unique regardless of case.
             */
            title?: string;
        };
        /**
         * SyncFailure
         * @description Why a run failed, as a closed set of stable codes (billing spec, decision AJ).
         * @enum {string}
         */
        SyncFailure: "calendar_unavailable" | "sevdesk_unavailable" | "sevdesk_refused";
        /**
         * SyncStatusResponse
         * @description How current billing's copy of the lesson calendar and of sevDesk is, one entry per source.
         */
        SyncStatusResponse: {
            /** @description The lesson calendar: billing's import of the appointments. */
            calendar_import: components["schemas"]["CalendarImportStatus"];
            /** @description sevDesk: billing's read of the invoices' payment state. */
            invoice_refresh: components["schemas"]["InvoiceRefreshStatus"];
        };
        /** SystemHealthCheckResponse */
        SystemHealthCheckResponse: {
            dependencies: components["schemas"]["DependenciesHealthCheckResponse"];
            status: components["schemas"]["HealthStatus"];
            /** Version */
            version: string;
            workers: components["schemas"]["WorkersHealthCheckResponse"];
        };
        /**
         * TopupBlocker
         * @description What stops a top-up from being created; reported all at once, in this order.
         * @enum {string}
         */
        TopupBlocker: "no_sevdesk_contact" | "subject_without_part";
        /**
         * TopupCreateRequest
         * @description Body of `POST /prepaid-accounts/{account_id}/topups`: a preview's positions and its fingerprint.
         */
        TopupCreateRequest: {
            /**
             * Fingerprint
             * @description The `fingerprint` of the preview of these positions: a top-up that would differ now is `preview_outdated`.
             */
            fingerprint: string;
            /** @description The positions of the preview, one per child and subject. */
            positions: components["schemas"]["TopupPositions"];
        };
        /**
         * TopupPositionRequest
         * @description A top-up's position: a child of the credit account, a subject and the minutes bought.
         */
        TopupPositionRequest: {
            /**
             * Minutes
             * @description The minutes bought: whole hours (a multiple of 60; 60 is "1 x"); quarter hours only in a remainder top-up,
             *     whose total equals the account's minus exactly.
             */
            minutes: number;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the child: one of the account read's `students`.
             */
            student_id: string;
            /**
             * Subject
             * @description A subject's label, as `GET /subjects` lists it (`Mathe`).
             */
            subject: string;
        };
        TopupPositions: components["schemas"]["TopupPositionRequest"][];
        /**
         * TopupPreviewPosition
         * @description A position of the preview as the create takes it back, with the child's name.
         */
        TopupPreviewPosition: {
            /**
             * Minutes
             * @description The minutes bought: whole hours (a multiple of 60; 60 is "1 x"); quarter hours only in a remainder top-up,
             *     whose total equals the account's minus exactly.
             */
            minutes: number;
            /**
             * Student Id
             * Format: uuid
             * @description ID of the child: one of the account read's `students`.
             */
            student_id: string;
            /**
             * Student Name
             * @description The child's name as the CRM shows it.
             */
            student_name: string;
            /**
             * Subject
             * @description A subject's label, as `GET /subjects` lists it (`Mathe`).
             */
            subject: string;
        };
        /**
         * TopupPreviewRequest
         * @description Body of `POST /prepaid-accounts/{account_id}/topups/preview`: the positions, or none for the proposal.
         */
        TopupPreviewRequest: {
            /**
             * @description One per child and subject, at most 100; leave it out for the proposal: the positions of the last top-up in
             *     whole hours, at today's rates.
             */
            positions?: components["schemas"]["TopupPositions"] | null;
        };
        /**
         * TopupPreviewResponse
         * @description What a top-up would make: its positions, its sum beside the account's default top-up, and the planned invoice
         *     with its fingerprint - or its blockers.
         */
        TopupPreviewResponse: {
            /**
             * Account Id
             * Format: uuid
             * @description ID of the credit account.
             */
            account_id: string;
            /**
             * Blockers
             * @description Every blocker, in this order: `no_sevdesk_contact` (the payer has no sevDesk contact), `subject_without_part`
             *     (no sevDesk part for a position's subject). Empty when the top-up can be created.
             */
            blockers: components["schemas"]["TopupBlocker"][];
            /**
             * Default Topup Cents
             * @description The account's default top-up, shown beside the sum; it is never applied.
             */
            default_topup_cents: number;
            /**
             * Fingerprint
             * @description What the create compares to refuse an outdated preview: it changes with the payer, its sevDesk contact, any
             *     rate, minutes, part name, text or the day, and with any top-up of the account stored since - so one preview
             *     creates one top-up. `null` without an invoice.
             */
            fingerprint: string | null;
            /** @description The planned top-up; `null` without positions or while a blocker is reported. */
            invoice: components["schemas"]["PlannedTopupResponse"] | null;
            /**
             * Payer Id
             * Format: uuid
             * @description ID of the account's payer, the invoice's recipient.
             */
            payer_id: string;
            /**
             * Payer Name
             * @description The payer's display name, as the CRM shows it.
             */
            payer_name: string;
            /**
             * Positions
             * @description What a create sends back with the fingerprint: one per child and subject, by the child's first name, then the
             *     subject. Empty for a proposal without a last top-up.
             */
            positions: components["schemas"]["TopupPreviewPosition"][];
            /**
             * Proposed
             * @description `true` when the request named no positions: `positions` is the proposal - the children, subjects and
             *     minutes of the last top-up in whole hours, priced at today's rates; none without such a top-up.
             */
            proposed: boolean;
            /**
             * Total Cents
             * @description The positions priced at today's rates, in cents; 0 without positions.
             */
            total_cents: number;
        };
        /**
         * TutorRole
         * @description The tutor role of a person.
         */
        TutorRole: {
            /**
             * Subjects
             * @description The subjects the tutor teaches, ordered by title.
             */
            subjects: components["schemas"]["SubjectResponse"][];
        };
        /**
         * TutorRoleRequest
         * @description Body of `PUT /persons/{party_id}/tutor`, and the `tutor` of `POST /persons`.
         */
        TutorRoleRequest: {
            /**
             * Subject Ids
             * @description IDs of the subjects the tutor teaches. Replaces the whole set; duplicates collapse.
             * @example [
             *       1,
             *       2
             *     ]
             */
            subject_ids?: number[];
        };
        /**
         * UserAccountCreateRequest
         * @description Body of `POST /users`: the person party an account is created for.
         */
        UserAccountCreateRequest: {
            /**
             * Email
             * @description Login e-mail address, needed for the password login. Stored lowercased, unique across all accounts. Omit
             *     it or send `null` for an account without one.
             * @example anna.schmidt@example.org
             */
            email?: string | null;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the person party the account belongs to. A company cannot hold one, a party at most one.
             * @example 7d9f4f3e-1c2b-4a5d-9e8f-0a1b2c3d4e5f
             */
            party_id: string;
            /**
             * Roles
             * @description Stored roles to give the account. The other roles follow from the CRM and cannot be set.
             * @example [
             *       "admin"
             *     ]
             */
            roles?: components["schemas"]["UserAccountRoleName"][];
        };
        /**
         * UserAccountDetail
         * @description A user account with everything an administrator needs - never the hash or the login counter.
         */
        UserAccountDetail: {
            /**
             * Created At
             * Format: date-time
             * @description When the account was created.
             */
            created_at: string;
            /**
             * Email
             * @description Login e-mail address, lowercased; `null` when the account has none.
             */
            email: string | null;
            /**
             * Has Password
             * @description Whether a password is set; an account without one cannot log in with a password yet.
             */
            has_password: boolean;
            /**
             * Id
             * Format: uuid
             * @description ID of the user account; the tokens of the person carry it as `principal_id`.
             */
            id: string;
            /**
             * Last Login At
             * @description When the person last logged in with their password; `null` until then - a Discord-user exchange is no login.
             */
            last_login_at: string | null;
            /**
             * Locked Until
             * @description Until when the password login is locked after failed attempts; `null` while it is not locked.
             */
            locked_until: string | null;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the person party the account belongs to.
             */
            party_id: string;
            /**
             * Roles
             * @description Every role the account holds, stored (`admin`) and derived from the CRM, sorted.
             */
            roles: components["schemas"]["Role"][];
            /** @description `active` from its creation; a `disabled` account cannot log in. */
            status: components["schemas"]["UserAccountStatus"];
            /**
             * Updated At
             * Format: date-time
             * @description When the account was last changed.
             */
            updated_at: string;
        };
        /**
         * UserAccountListItem
         * @description A user account as one entry of the list.
         */
        UserAccountListItem: {
            /**
             * Created At
             * Format: date-time
             * @description When the account was created.
             */
            created_at: string;
            /**
             * Email
             * @description Login e-mail address, lowercased; `null` when the account has none.
             */
            email: string | null;
            /**
             * Has Password
             * @description Whether a password is set; an account without one cannot log in with a password yet.
             */
            has_password: boolean;
            /**
             * Id
             * Format: uuid
             * @description ID of the user account; the tokens of the person carry it as `principal_id`.
             */
            id: string;
            /**
             * Last Login At
             * @description When the person last logged in with their password; `null` until then - a Discord-user exchange is no login.
             */
            last_login_at: string | null;
            /**
             * Party Id
             * Format: uuid
             * @description ID of the person party the account belongs to.
             */
            party_id: string;
            /**
             * Roles
             * @description Every role the account holds, stored (`admin`) and derived from the CRM, sorted.
             */
            roles: components["schemas"]["Role"][];
            /** @description `active` from its creation; a `disabled` account cannot log in. */
            status: components["schemas"]["UserAccountStatus"];
        };
        /**
         * UserAccountRoleName
         * @enum {string}
         */
        UserAccountRoleName: "admin";
        /**
         * UserAccountStatus
         * @enum {string}
         */
        UserAccountStatus: "active" | "disabled";
        /**
         * UserAccountUpdateRequest
         * @description Body of `PATCH /users/{user_id}`: only the fields that are sent change.
         */
        UserAccountUpdateRequest: {
            /**
             * Email
             * @description New login e-mail address, or `null` to remove it - refused while the account has a password. A change
             *     invalidates the account's unused invitation and reset tokens.
             */
            email?: string | null;
            /** @description New status. `disabled` revokes every session of the account; `active` is always allowed. */
            status?: components["schemas"]["UserAccountStatus"];
        };
        /**
         * UserSessionListItem
         * @description A live session of the caller's own account: one login through a client - never its refresh token.
         */
        UserSessionListItem: {
            /**
             * Client Id
             * @description Client ID of the application client the person logged in through.
             */
            client_id: string;
            /**
             * Client Name
             * @description Display name of that client.
             */
            client_name: string;
            /**
             * Created At
             * Format: date-time
             * @description When the person logged in.
             */
            created_at: string;
            /**
             * Current
             * @description Whether this is the session the calling token belongs to.
             */
            current: boolean;
            /**
             * Expires At
             * Format: date-time
             * @description When the session ends for good; refreshing does not extend it.
             */
            expires_at: string;
            /**
             * Id
             * Format: uuid
             * @description ID of the session; end it with `DELETE /me/sessions/{session_id}`.
             */
            id: string;
            /**
             * Last Used At
             * @description When the session was last refreshed; `null` until its first refresh.
             */
            last_used_at: string | null;
        };
        /** WorkerHealthCheckResponse */
        WorkerHealthCheckResponse: {
            status: components["schemas"]["HealthStatus"];
            worker_name: components["schemas"]["WorkerName"];
        };
        /**
         * WorkerName
         * @enum {string}
         */
        WorkerName: "housekeeping" | "jobs";
        /** WorkersHealthCheckResponse */
        WorkersHealthCheckResponse: {
            /** Checks */
            checks: {
                [key: string]: components["schemas"]["HealthStatus"];
            };
            status: components["schemas"]["HealthStatus"];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    system_root: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": unknown;
                };
            };
        };
    };
    auth_read_application_clients: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_ApplicationClientResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_create_application_client: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApplicationClientCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApplicationClientResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_read_application_client: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApplicationClientResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_update_application_client: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApplicationClientUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApplicationClientResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_grant_application_client_scopes: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApplicationClientScopeGrantRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApplicationClientResponse"];
                };
            };
            /** @description Invalid requested scope */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_revoke_application_client_scope: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
                /** @description Mode of the grant: `application` (for the client itself) or `delegated` (the ceiling for people). */
                mode: components["schemas"]["GrantMode"];
                /** @description Scope of the grant. */
                scope_key: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found / Application client scope grant not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_create_application_client_secret: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ApplicationClientSecretCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CreatedClientSecretResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found */
            404: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_revoke_application_client_secret: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                client_id: string;
                secret_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:clients:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Application client not found / Application client secret not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_list_discord_links: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only items changed at or after this instant, the boundary included. Write the offset as `Z` or percent-encode the `+`. A change carries the start time of its transaction and can appear behind newer ones: ask from the newest `updated_at` seen minus an overlap (5 minutes), and keep it fixed while paging. Deleted items are not reported, and pages are not a snapshot: filter by fixed facts only, and compare in full now and then. See "Change signals" in docs/ARCHITECTURE.md. */
                updated_since?: string | null;
                /** @description Only the links of this person party. */
                party_id?: string | null;
                /** @description Only active (`true`) or only unlinked (`false`) links. */
                active?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_DiscordLink_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:discord-links:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_redeem_discord_link_code: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DiscordLinkRedeemRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DiscordLink"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:exchange */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The Discord account is linked to another party */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid or expired token */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_get_discord_link: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The Discord user's snowflake, as a decimal string. */
                discord_user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DiscordLink"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:discord-links:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Discord link not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_link_discord_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The Discord user's snowflake, as a decimal string. */
                discord_user_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DiscordLinkRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DiscordLink"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The Discord account is linked to another party */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown party / A Discord link belongs to a person, not to a company */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_unlink_discord_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The Discord user's snowflake, as a decimal string. */
                discord_user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Discord link not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_get_me: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MeResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_change_my_password: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasswordChangeRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: account:self */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The current password is wrong / Password must be text of 8 to 128 characters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_list_my_sessions: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_UserSessionListItem_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: account:self */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_revoke_my_session: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of one of the caller's sessions. */
                session_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: account:self */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Session not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_redeem_password: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PasswordRedeemRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:login */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid or expired token / Password must be text of 8 to 128 characters */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_revoke_refresh_token: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RefreshTokenRevokeRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:login */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_create_token: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/x-www-form-urlencoded": components["schemas"]["Body_auth_create_token"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AccessTokenResponse"];
                };
            };
            /** @description Unsupported grant_type / Invalid requested scope / Invalid credentials or refresh token / Client may not use this grant */
            400: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid client credentials */
            401: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description A required parameter is missing */
            422: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_list_users: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only accounts in this status. */
                status?: components["schemas"]["UserAccountStatus"] | null;
                /** @description Only the account of this party; a party has at most one. */
                party_id?: string | null;
                /** @description Only the account with this login e-mail address, compared in its canonical form. */
                email?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_UserAccountListItem_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_create_user: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserAccountCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserAccountDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The party already has a user account / Another user account uses this e-mail address */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown party / A user account belongs to a person, not to a company */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_get_user: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserAccountDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_update_user: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UserAccountUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserAccountDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Another user account uses this e-mail address / The state of the user account does not allow this */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_issue_discord_link_code: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionTokenResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The state of the user account does not allow this */
            409: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_issue_invitation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionTokenResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The state of the user account does not allow this */
            409: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_issue_password_reset: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionTokenResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The state of the user account does not allow this */
            409: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    /** @description Always `no-store`: the operation answers with a plaintext secret, and no cache may keep any of its responses. */
                    "Cache-Control"?: "no-store";
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_add_user_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
                /** @description A stored role; the other roles follow from the CRM. */
                role: components["schemas"]["UserAccountRoleName"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserAccountDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_remove_user_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
                /** @description A stored role; the other roles follow from the CRM. */
                role: components["schemas"]["UserAccountRoleName"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found / The user account does not hold this role */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    auth_revoke_user_sessions: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the user account. */
                user_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: auth:users:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description User account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_billable_lessons: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only open lessons whose stored payer is this party. */
                payer_id?: string | null;
                /** @description Only the open lessons among these, at most 100; repeat the parameter for each id. With `limit` set to their number, one call reads the rows of a block's `lesson_ids` - also of a block without a payer. */
                lesson_id?: string[] | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_LessonResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_payer_blocks: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only blocks in this state: `ready`, `deferred` or `blocked`. */
                state?: components["schemas"]["BlockState"] | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_PayerBlockResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_payer_block_summary: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PayerBlockSummaryResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_calendar_aliases: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CalendarAliasResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_create_calendar_alias: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CalendarAliasCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CalendarAliasResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description An alias for this calendar name already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_calendar_alias: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the calendar alias. */
                alias_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Calendar alias not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_calendar_events: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_CalendarEventResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_assign_calendar_event: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the calendar occurrence. */
                event_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CalendarEventAssignRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Calendar event not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The calendar event already has a lesson / The student already has a lesson at this start / An alias for this calendar name already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student / The calendar event cannot become a lesson: its start is not on a whole minute */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_dismiss_calendar_event: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the calendar occurrence. */
                event_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Calendar event not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_import_calendar: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CalendarImportRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CalendarImportResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lesson calendar could not be read */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_invoices: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only the invoices of this view: `all`; `draft`; `open` (display states `open`, `partly_paid` and `overdue`); `overdue`; `paid`; `cancelled` (`cancelled` and `discarded`); `attention` - what waits for a person: `pending`, `unknown`, `needs_check`, and a `created` or `issued` invoice with `drift` or `sevdesk_missing` - an issued top-up with `sevdesk_amount_differs`. A `failed`, `cancelled` or `discarded` invoice is never in `attention`, whatever its flags. */
                view?: components["schemas"]["InvoiceView"];
                /** @description Search text, split on whitespace: an invoice matches when every word appears, ignoring case, in its sevDesk number, or when every word matches its payer as `GET /crm/parties?q=` matches a party - the first name, the last name, the company name or a contact value. Students are not searched. */
                q?: string | null;
                /** @description Only the invoices of this payer's party. */
                payer_id?: string | null;
                /** @description Only the invoices of this kind: `lessons`, or `topup` - a credit account's top-ups. */
                kind?: components["schemas"]["InvoiceKind"] | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_InvoiceResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_create_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["InvoiceCreateRequest"];
            };
        };
        responses: {
            /** @description In `dry_run`: the draft it would have created; nothing stored, nothing sent. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlannedDraftResponse"];
                };
            };
            /** @description The invoice as stored: `created`, `failed` or `unknown`. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lesson has an active charge / The invoice would differ from its preview: preview it again */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lessons or positions do not all belong to the payer billed / The lessons cannot be invoiced: their preview reports a blocker */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_preview_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["InvoicePreviewRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoicePreviewResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lessons or positions do not all belong to the payer billed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_invoice_summary: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceSummaryResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceDetailResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_accept_sevdesk_amount: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The invoice's state does not allow this action / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_discard_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The invoice's state does not allow this action */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_mark_invoice_cancelled: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The invoice's state does not allow this action / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_reconcile_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceReconcileResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The invoice's state does not allow this action / The invoice cannot be reconciled yet: sevDesk may still be saving its draft */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_refresh_invoice: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the invoice. */
                invoice_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceRefreshResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invoice not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The invoice's state does not allow this action */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_lessons: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only lessons starting on this day or later, as a day in `Europe/Berlin` (included). */
                from?: string | null;
                /** @description Only lessons starting on this day or earlier, as a day in `Europe/Berlin` (included). */
                to?: string | null;
                /** @description Only lessons of this student party. */
                student_id?: string | null;
                /** @description Only lessons in this status. */
                status?: components["schemas"]["LessonStatus"] | null;
                /** @description Only lessons whose stored payer is this party. */
                payer_id?: string | null;
                /** @description Only lessons that are billable (`true`) or are not (`false`). */
                billable?: boolean | null;
                /** @description Only lessons that have ended (`true`: start plus minutes is the request's time or earlier) or have not (`false`). */
                ended?: boolean | null;
                /** @description Only lessons a person decided (`true`) or nobody did (`false`). `ended=true&confirmed=false` is "not confirmed yet". */
                confirmed?: boolean | null;
                /** @description Only lessons that can be `held` at the request's time (`true`: the start is at most 30 minutes later, exactly 30 minutes included, or past) or not yet (`false`), whatever their status. `holdable=true&confirmed=false` lists the lessons that can be ticked and nobody decided. */
                holdable?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_LessonResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_create_lesson: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LessonCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The student already has a lesson at this start */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student / A rate must be at least 0 cents per hour and divisible by 4 / A lesson can be held only from 30 minutes before its start */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_quote_lesson: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LessonQuoteRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonQuote"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lesson has an active charge / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student / A rate must be at least 0 cents per hour and divisible by 4 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_lesson: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the lesson. */
                lesson_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_update_lesson: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the lesson. */
                lesson_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LessonUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The student already has a lesson at this start / The lesson has an active charge / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student / A rate must be at least 0 cents per hour and divisible by 4 / Only a held or cancelled lesson can be billable / A lesson can be held only from 30 minutes before its start */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_record_cancellation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the lesson. */
                lesson_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CancellationRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lesson has an active charge / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_preview_cancellation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the lesson. */
                lesson_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CancellationPreviewRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CancellationPreview"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_resolve_lesson_payer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the lesson. */
                lesson_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LessonPayerResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Lesson not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lesson has an active charge / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_put_deferral: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["DeferralPutRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DeferralResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description A deferral must end on a day after today */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_deferral: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_put_manual_billing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ManualBillingPutRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ManualBillingResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The payer already has an open credit account */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_manual_billing: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_put_sevdesk_contact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SevdeskContactPutRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SevdeskContactResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The party or the sevDesk contact is already linked */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_sevdesk_contact: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party: a person or a company. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_payment_request: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description The invoice's number as sevDesk prints it: capitals, digits, `.`, `_` and `-`, at most 32 characters, starting with a capital or a digit. */
                invoice_number: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PaymentRequest"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:payment:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description No payable invoice has this number */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_prepaid_accounts: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only the accounts of this payer's party, closed ones included. */
                payer_id?: string | null;
                /** @description Only the accounts whose `low_credit` is this value - `true`: those to remind of a top-up. The filter selects the item's own flag. */
                low_credit?: boolean | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_PrepaidAccountResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_open_prepaid_account: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PrepaidAccountCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidSettlementResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The payer is billed by hand / The payer already has an open credit account / A new credit account must start on or after the day the last one closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_prepaid_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidAccountResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_update_prepaid_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PrepaidAccountUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidAccountResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_close_prepaid_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidAccountResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description A lesson after today is charged to the credit account / A top-up of the credit account is still outstanding / A credit account closes only at balance 0 */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_add_prepaid_adjustment: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PrepaidAdjustmentRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidEntryResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_void_prepaid_entry: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
                /** @description ID of the credit entry, as the statement shows it. */
                entry_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PrepaidEntryVoidRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidEntryResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found / Credit entry not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The credit entry is voided already / The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Only an adjustment can be voided here */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_settle_prepaid_account: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidSettlementResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_prepaid_statement: {
        parameters: {
            query?: {
                /** @description Also show the voided rows, each with the balance before it; they change no sum. */
                include_voided?: boolean;
            };
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PrepaidStatementResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_create_topup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TopupCreateRequest"];
            };
        };
        responses: {
            /** @description In `dry_run`: the draft it would have created; nothing stored, nothing sent. */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PlannedTopupDraftResponse"];
                };
            };
            /** @description The top-up invoice as stored: `created`, `failed` or `unknown`. */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["InvoiceResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The credit account is closed / The invoice would differ from its preview: preview it again */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lessons or positions do not all belong to the payer billed / The top-up's amount is out of range: at least 1 cent, whole hours unless it pays the minus exactly / The lessons cannot be invoiced: their preview reports a blocker */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_preview_topup: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the credit account. */
                account_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TopupPreviewRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TopupPreviewResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Credit account not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The credit account is closed */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The lessons or positions do not all belong to the payer billed / The top-up's amount is out of range: at least 1 cent, whole hours unless it pays the minus exactly */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_sevdesk_parts: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_SevdeskPartResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_student_payer: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the student's party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["StudentPayerResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_rates: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path: {
                /** @description ID of the student's party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_RateResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_put_rate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the student's party. */
                party_id: string;
                /** @description The day the rate takes effect; it holds until the next rate's day. */
                valid_from: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RatePutRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RateResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown student / A rate must be at least 0 cents per hour and divisible by 4 */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_rate: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the student's party. */
                party_id: string;
                /** @description The day the rate takes effect; it holds until the next rate's day. */
                valid_from: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found / Rate not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_subject_parts: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_SubjectPartResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_put_subject_part: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the CRM subject. */
                subject_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SubjectPartRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SubjectPartResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The subject's sevDesk part was changed meanwhile */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The sevDesk account has no such part */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description sevDesk could not be read / The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_delete_subject_part: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the CRM subject. */
                subject_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description The knotum API refused to use sevDesk: the configuration or the account could not be confirmed */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_list_subjects: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_BillableSubject_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    billing_get_sync_status: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SyncStatusResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: billing:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    calendar_list_mailboxes: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_Mailbox_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: calendar:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    calendar_create_mailbox: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MailboxCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Mailbox"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: calendar:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description A mailbox with this address already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    calendar_update_mailbox: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the mailbox. */
                mailbox_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["MailboxUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Mailbox"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: calendar:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Mailbox not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    calendar_sync_mailbox: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the mailbox. */
                mailbox_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            202: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: calendar:manage */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Mailbox not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_create_company: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CompanyCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompanyDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_update_company: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CompanyUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CompanyDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Company not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_list_parties: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description Only parties of this type. */
                type?: components["schemas"]["PartyType"] | null;
                /** @description Only persons holding this role. */
                role?: components["schemas"]["PartyRole"] | null;
                /** @description Only persons having this subject - in the given `role`, or in any role without one. */
                subject_id?: number | null;
                /** @description Search text, split on whitespace. Every word must appear, ignoring case, in the first name, the last name, the company name or a contact value. Searching for an e-mail address doubles as the duplicate check before creating a party. A phone number is stored in E.164 (`+491711234567`), so search for its digits without the national leading zero: `171 1234567`. */
                q?: string | null;
                /** @description Only items changed at or after this instant, the boundary included. Write the offset as `Z` or percent-encode the `+`. A change carries the start time of its transaction and can appear behind newer ones: ask from the newest `updated_at` seen minus an overlap (5 minutes), and keep it fixed while paging. Deleted items are not reported, and pages are not a snapshot: filter by fixed facts only, and compare in full now and then. See "Change signals" in docs/ARCHITECTURE.md. */
                updated_since?: string | null;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_PartyListItem_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:read or crm:read:own */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_get_party: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PartyDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:read or crm:read:own */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_delete_party: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party is still in use */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_add_contact_info: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactInfoCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactInfoResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Contact info already exists for this party */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_remove_contact_info: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
                /** @description ID of the contact info, as listed in the party detail. */
                contact_info_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Contact info not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_update_contact_info: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
                /** @description ID of the contact info, as listed in the party detail. */
                contact_info_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ContactInfoUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ContactInfoResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Contact info not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Contact info already exists for this party */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Value is not valid for this contact info type */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_list_relations: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
                /** @description `outgoing`: only relations starting at this party; `incoming`: only those pointing to it. Both by default. */
                direction?: components["schemas"]["RelationDirection"] | null;
                /** @description Only relations of this type. */
                type?: components["schemas"]["PartyRelationType"] | null;
            };
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_RelationResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_put_relation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
                /** @description Type of the relation, read from the first party: `{party_id}` is `parent_of` `{to_party_id}`. */
                type: components["schemas"]["PartyRelationType"];
                /** @description ID of the party the relation points to, e.g. the child of `parent_of`. */
                to_party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RelationResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party not found / Related party not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Invalid party relation */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_remove_relation: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
                /** @description Type of the relation, read from the first party: `{party_id}` is `parent_of` `{to_party_id}`. */
                type: components["schemas"]["PartyRelationType"];
                /** @description ID of the party the relation points to, e.g. the child of `parent_of`. */
                to_party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Party relation not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_create_person: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PersonCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown subject */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_update_person: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PersonUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Person not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_put_student_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["StudentRoleRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Person not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown subject */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_remove_student_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Person not found / Role not assigned */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_put_tutor_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["TutorRoleRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PersonDetail"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Person not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Unknown subject */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_remove_tutor_role: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the party. */
                party_id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Person not found / Role not assigned */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_list_subjects: {
        parameters: {
            query?: {
                /** @description Maximum number of items to return. */
                limit?: number;
                /** @description Number of items to skip before the first returned item. */
                offset?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["Page_SubjectResponse_"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:read */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_create_subject: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SubjectCreateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SubjectResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_delete_subject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the subject. */
                subject_id: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject is still assigned to students or tutors */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    crm_update_subject: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description ID of the subject. */
                subject_id: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SubjectUpdateRequest"];
            };
        };
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SubjectResponse"];
                };
            };
            /** @description Missing or invalid bearer token */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Missing required scope: crm:write */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject not found */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Subject already exists */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    system_health_check: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SystemHealthCheckResponse"];
                };
            };
        };
    };
    system_dependencies_health_check: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DependenciesHealthCheckResponse"];
                };
            };
        };
    };
    system_dependency_health_check: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                dependency_name: components["schemas"]["DependencyName"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DependencyHealthCheckResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
    system_liveness_check: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthCheckResponse"];
                };
            };
        };
    };
    system_workers_health_check: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkersHealthCheckResponse"];
                };
            };
        };
    };
    system_worker_health_check: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                worker_name: components["schemas"]["WorkerName"];
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Successful Response */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["WorkerHealthCheckResponse"];
                };
            };
            /** @description Request validation failed */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    /**
                     * @example {
                     *       "code": "validation_error",
                     *       "detail": "Request validation failed",
                     *       "errors": [
                     *         {
                     *           "loc": [
                     *             "query",
                     *             "limit"
                     *           ],
                     *           "message": "Input should be less than or equal to 100",
                     *           "type": "less_than_equal"
                     *         }
                     *       ]
                     *     }
                     */
                    "application/json": components["schemas"]["ErrorResponse"];
                };
            };
        };
    };
}
