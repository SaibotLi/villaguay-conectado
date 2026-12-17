$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
$catalogPath = Join-Path $root 'src/data/services.json'
$previous = @{}
foreach ($entry in (Get-Content -LiteralPath $catalogPath -Raw -Encoding utf8 | ConvertFrom-Json)) {
    $previous[$entry.id] = $entry
}
$catalog = Import-Csv -LiteralPath (Join-Path $root 'docs/servicios-villaguay.csv') -Encoding utf8
$items = foreach ($item in $catalog) {
    $rawPhone = if ($item.telefono) { $item.telefono.Trim() } else { '' }
    $phone = if ($rawPhone -match '^(A consultar|03455-000000)$') { '' } else { $rawPhone }
    [ordered]@{
        id = $item.id
        name = $item.nombre
        category = $item.rubro
        address = $item.direccion
        phone = $phone
        mapsUrl = $item.google_maps
        mapsStatus = switch ($item.tipo_enlace_maps) {
            'ubicación por coordenadas' { 'coordinates' }
            'búsqueda de negocio confirmado en Maps' { 'listed' }
            'ficha de Google Maps' { 'profile' }
            default { 'search' }
        }
        instagram = $item.instagram
        hours = @($item.horarios -split ' \| ' | Where-Object { $_ })
    }
}
$items = @($items) + @(foreach ($id in @('dion', 'g24')) {
    if ($previous.ContainsKey($id) -and $id -notin $catalog.id) {
        $previous[$id]
    }
})
ConvertTo-Json -InputObject @($items) -Depth 4 -Compress |
    Set-Content -LiteralPath $catalogPath -Encoding utf8
