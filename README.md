# NumberBridge Marketplace

BUILD A PROFESSIONAL VIRTUAL PHONE NUMBER MARKETPLACE



Create a complete, modern and scalable virtual phone number marketplace inspired by SMSFull.



The platform allows customers to purchase temporary virtual phone numbers for permitted SMS OTP verification services and receive verification messages directly on the website.



PROJECT OBJECTIVE:



Build a real commercial platform, not a static demo.



The platform must support customer accounts, wallet balances, temporary number purchases, SMS activations, transaction history, manual deposits, provider API integrations and a complete administrator dashboard.



1. DESIGN AND BRAND IDENTITY



Create a premium, modern technology marketplace.



Design requirements:



- Mobile-first responsive interface.

- Professional white and light background.

- Turquoise and blue gradient accents.

- Rounded cards.

- Clean typography.

- Smooth animations.

- Professional icons.

- Modern navigation.

- Fast loading.

- Excellent Android mobile experience.



Use Portuguese as the default language.



Prepare the architecture for future English language support.



Use a configurable project name and logo. Do not permanently hardcode the brand name.



2. CUSTOMER AUTHENTICATION



Use Supabase Authentication.



Implement:



- Email registration.

- Login.

- Logout.

- Email verification.

- Password recovery.

- User profile.

- User account settings.

- Secure authenticated sessions.



Each customer must have a unique Supabase user ID (UID).



Create customer roles:



- customer

- admin



Only authorized administrators can access administrative pages.



Never allow users to assign themselves the admin role.



3. MAIN CUSTOMER DASHBOARD



Create the main page named BUY / COMPRAR.



Header:



- Platform logo.

- Wallet balance.

- Notifications.

- Navigation menu.



Main content:



A. Country selector:



- Country flags.

- Country names.

- Search countries.

- Only display countries available from active providers.



B. Operator selector:



- Display available operators.

- Support automatic operator selection when supported.



C. Service search:



- Search by service name.

- Search by category.

- Popular services.

- Favorite services.



D. Service catalog:



- WhatsApp.

- Telegram.

- Instagram.

- Other supported services.



Only show services explicitly supported by configured providers and permitted by their terms.



Each service card must display:



- Service icon.

- Service name.

- Available number quantity.

- Current price.

- Buy button.

- Favorite button.



Prices and availability must come from real provider data.



Do not invent availability or prices.



4. NUMBER PURCHASE SYSTEM



Implement a complete number activation workflow.



When a customer selects a service:



1. Check wallet balance.

2. Query the configured provider API.

3. Retrieve available countries and prices.

4. Retrieve available numbers.

5. Display the actual price.

6. Allow the customer to confirm the purchase.

7. Reserve or purchase the number through the provider API.

8. Deduct the correct amount from the customer's wallet.

9. Create an activation record.

10. Display the purchased number.



Use secure server-side functions.



Never expose provider API keys in frontend code.



Prevent duplicate purchases and duplicate wallet deductions.



Use atomic database operations.



If the provider purchase fails, do not charge the customer.



5. ACTIVATIONS PAGE



Create a dedicated ACTIVATIONS page.



Display:



- Purchased phone number.

- Country.

- Service.

- Provider.

- Purchase price.

- Activation date.

- Expiration time.

- Activation status.

- Received SMS messages.

- OTP verification code.



Activation statuses:



- Pending

- Waiting for SMS

- SMS received

- Completed

- Cancelled

- Expired

- Refunded



Retrieve incoming SMS through provider APIs or webhooks.



Automatically refresh activation status.



Allow customers to copy:



- Phone number.

- Received verification code.



Allow cancellation when supported by the provider.



Implement provider-specific refund rules.



Never fabricate SMS messages or verification codes.



6. WALLET SYSTEM



Create a secure customer wallet.



Display:



- Available balance.

- Total deposits.

- Total purchases.

- Transaction history.



Wallet transaction types:



- Deposit.

- Number purchase.

- Refund.

- Administrative credit.

- Administrative debit.



Display transaction dates, descriptions and amounts.



Wallet balance must be managed securely on the server.



Never allow customers to modify their own balance.



7. MOZAMBIQUE PAYMENT SYSTEM



Implement manual mobile money deposits for customers registered in Mozambique.



Supported methods initially:



- E-Mola.

- M-Pesa.

- M-Kesh.



These payment methods must be dynamically loaded from the database.



Do not hardcode recipient numbers.



Customer deposit process:



1. Customer selects a mobile money payment method.

2. Display recipient phone number.

3. Display account holder name.

4. Display payment instructions.

5. Display USSD instructions:

   E-Mola: *898#

   M-Pesa: *150#

6. Customer manually transfers money.

7. Customer enters the amount in MZN.

8. Customer enters the transaction ID.

9. Customer enters the sender's phone number.

10. Customer may upload a payment receipt.

11. Customer clicks the button labeled exactly "Já paguei".



Create a pending deposit request.



Do not automatically credit the customer's wallet.



Only an administrator can approve the deposit and credit the wallet.



Other countries must not see Mozambique-only mobile money methods.



Use the authenticated user's registered country.



Prepare the payment architecture for additional countries and payment methods in the future.



8. CUSTOMER ACCOUNT



Create an account page with:



- Customer name.

- Email.

- UID.

- Country.

- Wallet balance.

- Registration date.

- Account settings.

- Transaction history.

- Purchase history.

- Logout.



Allow customers to contact support.



9. NOTIFICATIONS



Create notifications for:



- Successful purchases.

- Received SMS.

- Deposit submitted.

- Deposit approved.

- Deposit rejected.

- Refund issued.

- Activation expired.



10. ADMINISTRATOR DASHBOARD



Build a complete protected administration panel.



Dashboard statistics:



- Total customers.

- Total revenue.

- Total wallet balances.

- Total number purchases.

- Active activations.

- Pending deposits.

- Approved deposits.

- Rejected deposits.

- Provider performance.



ADMIN MANAGEMENT MODULES:



A. Customer Management



- View customers.

- Search by UID, name or email.

- View customer wallet.

- View purchase history.

- View deposit history.

- Suspend accounts.

- Restore accounts.



B. Provider Management



- Add providers.

- Edit providers.

- Enable or disable providers.

- Configure API credentials securely.

- Configure provider priority.

- Configure provider-specific markup.

- Monitor provider availability.

- Monitor API errors.



C. Country Management



- Add countries.

- Edit countries.

- Enable or disable countries.

- Configure supported operators.



D. Service Management



- Add services.

- Edit services.

- Upload service icons.

- Configure service categories.

- Enable or disable services.

- Configure supported countries.

- Configure profit margins.



E. Activation Management



- View all activations.

- Search by customer UID.

- Search by phone number.

- View provider response.

- View activation status.

- View transaction details.



F. Wallet Management



- Search customers.

- View wallet balances.

- Manually credit customer wallets.

- Manually debit customer wallets.

- Require a reason for administrative adjustments.

- Maintain a complete financial audit log.



G. Manual Payment Management



Create separate payment sections:



- All manual deposits.

- Pending E-Mola.

- Pending M-Pesa.

- Pending M-Kesh.

- Approved deposits.

- Rejected deposits.



Allow administrators to:



- Review transaction IDs.

- Review sender phone numbers.

- Open uploaded receipts.

- See customer UID.

- Approve deposits.

- Reject deposits.

- Enter rejection reasons.



Crediting must happen exactly once.



H. Payment Method Management



Allow administrators to:



- Add payment methods.

- Remove or archive payment methods.

- Edit payment method names.

- Upload logos.

- Configure recipient numbers.

- Configure account holder names.

- Configure currencies.

- Configure minimum and maximum deposits.

- Configure instructions.

- Configure supported countries.

- Enable or disable payment methods.



All changes must be reflected dynamically in customer checkout without modifying frontend code.



I. Support Management



- View customer support requests.

- Respond to customers.

- Manage support tickets.

- Track ticket status.



11. SUPABASE DATABASE



Create a scalable relational database.



Required tables:



- profiles

- wallets

- wallet_transactions

- countries

- operators

- services

- providers

- provider_credentials

- provider_services

- activations

- sms_messages

- manual_deposits

- payment_methods

- support_tickets

- notifications

- admin_audit_logs



Create proper foreign keys, indexes and timestamps.



Use PostgreSQL constraints.



Use Supabase Row Level Security on all sensitive tables.



12. API INTEGRATION ARCHITECTURE



Prepare an extensible provider integration system.



Use Supabase Edge Functions for:



- Fetching countries.

- Fetching services.

- Fetching prices.

- Checking availability.

- Purchasing numbers.

- Checking activation status.

- Retrieving SMS messages.

- Cancelling activations.



Each provider must have an independent integration adapter.



Never assume all providers use the same API format.



Store API secrets in Supabase secrets.



Never expose API keys in the browser.



Do not invent API endpoints or fake provider responses.



Build the integration architecture so that real providers can be connected later.



13. SECURITY AND FINANCIAL PROTECTION



Implement:



- Supabase RLS.

- Server-side authorization.

- Admin role verification.

- Secure wallet transactions.

- Duplicate transaction prevention.

- Idempotent purchase operations.

- Audit logs.

- Private receipt storage.

- Input validation.

- Rate limiting.

- Secure webhook verification.



Do not allow:



- Customer balance manipulation.

- Unauthorized administrative access.

- Duplicate wallet credits.

- Fake payment approvals.

- Unauthorized provider API calls.



Only support verification use cases permitted by applicable laws and provider/platform terms. Do not support financial account verification, government identity verification, account takeover or other prohibited uses.



14. DEVELOPMENT INSTRUCTIONS



Build the actual working frontend and Supabase architecture.



Do not create fake provider APIs.



Do not simulate successful purchases.



Do not create fake SMS codes.



Do not claim that payment integrations are active when they are not configured.



Use clear loading, empty, error and success states.



Preserve a modular architecture for future development.



Start by implementing:



1. Project structure.

2. Responsive design.

3. Authentication.

4. Customer dashboard.

5. Wallet.

6. Database architecture.

7. Administrator dashboard.

8. Manual Mozambique payment system.



Leave provider API connections prepared for the next development phase.



At the end, report which features are actually implemented and which still require external API credentials or configuration.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0473590b-3c83-4114-be0f-f1194475d6e0).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
