# Paseo-Plugins einrichten

Wähle in Paseo den Host, auf dem der Agent läuft. Öffne dort **Settings → Plugins**. Die Auswahl gilt pro Host. Die folgenden Werte beziehen sich auf die unter Windows geprüften Versionen.

Smart Session und Progress sind seit 2026-12-02 entfernt. Ticket-Kommentare, `/handoff` und die Übergabe in quota-guard ersetzen sie.

## Turn Speed 1.4.2

Behalte die folgenden Standardwerte. Sie zeigen die aktuelle Ausgabegeschwindigkeit während der Arbeit und halten das Eingabefeld bei inaktiven Agenten frei.

| Einstellung | Empfehlung |
| --- | --- |
| Speed basis · Live smoothing window | **Live decode · 2 s** |
| Show pills for idle agents · Cache hit rate in the pill | **Beide aus** |
| Token format · Cache read accounting | **1.2k · Auto** |
| Manual chars per token · Implausible rate limit | **Aus (automatisch) · 400 tok/s** |

Öffne die Geschwindigkeitsanzeige während einer Antwort für Details zu Wartezeit, Tokens und Cache. Das Zeichen **≈** kennzeichnet geschätzte Werte. Für die konfigurierten Provider ist keine Änderung nötig. [Turn Speed von Bogdan Yanysh im Plugin-Katalog](https://paseo.sh/plugins/drenalol/turn-speed)
