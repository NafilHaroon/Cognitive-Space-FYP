Windows Stripe CLI quick setup

If you see an error like:

  Stripe CLI: 'stripe' is not recognized as an internal or external command,
  operable program or batch file.

It means the Stripe CLI is not installed or not on your PATH.

Install Stripe CLI on Windows (recommended):

1. Using Scoop (recommended):
   - Install Scoop if you don't have it: https://scoop.sh/
   - Then run in PowerShell (as the project root or any folder):

     scoop install stripe

2. Using the MSI installer:
   - Download the latest Windows installer from https://stripe.com/docs/stripe-cli
   - Run the MSI and follow the prompts. Make sure "Add to PATH" is selected.

3. Verify installation in a new PowerShell session:

   where stripe

Running the backend with Stripe CLI (preferred)

Open one PowerShell terminal for the backend and run from the project root:

  # from project root (E:\Cognitive Space)
  cd BackEnd; node start-with-stripe.js

Notes and troubleshooting

- If PowerShell complains about script execution policy when running local scripts, run:

  Set-ExecutionPolicy Bypass -Scope Process

- The automated script prefers to be run from the repository root (as shown above).
  If you run it from inside the `BackEnd` folder, just run:

  node start-with-stripe.js

- If you don't want to use the Stripe CLI, the script will continue and you can still run the backend with:

  cd BackEnd; npm start

If you still have problems, paste the exact terminal output here and I'll help further.