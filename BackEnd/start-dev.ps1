# DEVELOPMENT STARTUP SCRIPT
# This script automates the entire development environment startup

Write-Host "🚀 Starting Cognitive Space Development Environment..." -ForegroundColor Green

# Function to extract webhook secret from Stripe CLI output
function Get-WebhookSecret {
    param($Output)
    $match = [regex]::Match($Output, "whsec_[a-zA-Z0-9_]+")
    if ($match.Success) {
        return $match.Value
    }
    return $null
}

# Function to update .env file
function Update-EnvFile {
    param($WebhookSecret)
    
    $envPath = Join-Path $PSScriptRoot ".env"
    
    if (Test-Path $envPath) {
        $envContent = Get-Content $envPath -Raw
        
        if ($envContent -match "STRIPE_WEBHOOK_SECRET=") {
            $envContent = $envContent -replace "STRIPE_WEBHOOK_SECRET=.*", "STRIPE_WEBHOOK_SECRET=$WebhookSecret"
        } else {
            $envContent += "`nSTRIPE_WEBHOOK_SECRET=$WebhookSecret`n"
        }
        
        Set-Content $envPath $envContent
        Write-Host "✅ .env file updated with new webhook secret" -ForegroundColor Green
    }
}

try {
    Write-Host "1️⃣ Starting Stripe CLI..." -ForegroundColor Yellow
    
    # Start Stripe CLI and capture webhook secret
    $stripeJob = Start-Job -ScriptBlock {
        stripe listen --forward-to localhost:5000/api/payments/webhook
    }
    
    # Wait for webhook secret
    $webhookSecret = $null
    $timeout = 15
    $elapsed = 0
    
    Write-Host "   Waiting for webhook secret..." -ForegroundColor Gray
    
    do {
        Start-Sleep -Seconds 1
        $elapsed++
        
        $output = Receive-Job $stripeJob -ErrorAction SilentlyContinue
        if ($output) {
            Write-Host "   Stripe CLI: $output" -ForegroundColor Gray
            $webhookSecret = Get-WebhookSecret $output
            if ($webhookSecret) {
                Write-Host "   ✅ Webhook secret captured: $($webhookSecret.Substring(0, 20))..." -ForegroundColor Green
                break
            }
        }
    } while ($elapsed -lt $timeout)
    
    if (-not $webhookSecret) {
        throw "Failed to capture webhook secret from Stripe CLI"
    }
    
    Write-Host "2️⃣ Updating .env file..." -ForegroundColor Yellow
    Update-EnvFile $webhookSecret
    
    Write-Host "3️⃣ Starting backend server..." -ForegroundColor Yellow
    Set-Location $PSScriptRoot
    Start-Process powershell -ArgumentList "-Command", "npm start" -WindowStyle Normal
    
    Write-Host "4️⃣ Starting frontend server..." -ForegroundColor Yellow
    Set-Location (Join-Path $PSScriptRoot "..\FrontEnd")
    Start-Process powershell -ArgumentList "-Command", "npm run dev" -WindowStyle Normal
    
    Write-Host "5️⃣ Starting chatbot server..." -ForegroundColor Yellow
    Set-Location "E:\Cognitive Space\semantic-qa-fyp"
    Start-Process powershell -ArgumentList "-Command", ".\venv\Scripts\Activate.ps1; python run_server.py" -WindowStyle Normal
    
    Write-Host "`n✅ All services started successfully!" -ForegroundColor Green
    Write-Host "📋 Development environment ready:" -ForegroundColor Cyan
    Write-Host "   • Backend Server: http://localhost:5000" -ForegroundColor White
    Write-Host "   • Frontend Server: http://localhost:5173" -ForegroundColor White
    Write-Host "   • Chatbot Server: http://localhost:8000" -ForegroundColor White
    Write-Host "   • Stripe CLI: Running in background" -ForegroundColor White
    
    Write-Host "`n💡 Press Ctrl+C to stop all services" -ForegroundColor Yellow
    
    # Keep script running and monitor Stripe CLI
    do {
        Start-Sleep -Seconds 5
        $output = Receive-Job $stripeJob -ErrorAction SilentlyContinue
        if ($output) {
            Write-Host "   Stripe CLI: $output" -ForegroundColor Gray
        }
    } while ($true)
    
} catch {
    Write-Host "❌ Startup failed: $($_.Exception.Message)" -ForegroundColor Red
    if ($stripeJob) {
        Stop-Job $stripeJob
        Remove-Job $stripeJob
    }
    exit 1
} finally {
    if ($stripeJob) {
        Stop-Job $stripeJob
        Remove-Job $stripeJob
    }
}
