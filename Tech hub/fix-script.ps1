$content = Get-Content "script.js" -Raw
$old = 'products = products.filter(p => p.id !== id);\1saveProductsToStorage();(''Product deleted successfully!'');'
$new = 'products = products.filter(p => p.id !== id);
        saveProductsToStorage();
        showSuccessPopup(''Product deleted successfully!'');'
$content = $content -replace [regex]::Escape($old), $new
Set-Content -Path "script.js" -Value $content
