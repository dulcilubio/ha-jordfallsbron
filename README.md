# Jordfallsbron 0.3.0

Home Assistant-app för lokal bildanalys på amd64 och aarch64. Appen läser kameran Jordfallsbron Öst västerut varje minut via projektets bildproxy. Modellen hämtas från bron.lovable.app vid första analysen efter start. Internet krävs. Ingen webbläsare behöver vara öppen.

## Installera eller uppdatera

1. Lägg till https://github.com/dulcilubio/ha-jordfallsbron i Inställningar → Appar → Installera app → ⋮ → Arkiv. Har du 0.1.0 eller 0.2.0 räcker det att söka efter uppdateringar.
2. Installera eller uppdatera Jordfallsbron och starta den. Låt report vara avstängd och anon_key tom. En eventuell gammal nyckel har företräde.
3. Läs loggen efter ett par minuter. Analystiden gäller bildbehandling och modellkörning, utan nätverk och modellhämtning. Samma bild analyseras bara en gång.
4. Med en MQTT-tjänst via Supervisor (exempelvis Mosquitto broker), MQTT-integrationen och standardprefixet homeassistant visas enheten Jordfallsbron med Broläge, Modellpoäng, Analystid, Bildtid och Rapportering. Vid omstart kan första värdet dröja en minut.
5. Utan MQTT fungerar analys och rapportering ändå. För REST kan du lägga in [sensor.yaml](https://github.com/dulcilubio/ha-jordfallsbron/blob/main/sensor.yaml) i configuration.yaml. Byt ut byt-till-appens-vardnamn mot appens värdnamn från informationsfliken. Slå ihop med eventuell befintlig rest-lista och ladda om REST. En tidigare REST-sensor kan ligga kvar. Exponera inte port 8099 externt.

## Frivillig rapportering

Jämför först med kameran, även i mörker och vid broöppning. Modellpoängen är ingen garanti. Använd aldrig sensorn för säkerhetskritiska beslut.

Aktivera report, spara och starta om för att skicka bildtid, bild-URL, bedömning, modellpoäng och ett slumpmässigt installations-ID till projektets bridge-vote. En godkänd röst kan direkt ändra publik status och historik. Webbplatsens publika anon-nyckel ingår. Ange aldrig en hemlig nyckel. Stäng av report och starta om för att sluta rapportera.

Skickad betyder att servern tillämpade rösten. Redan behandlad betyder att samma bild redan hanterats. Modellen avstår vid N/A, poäng under 80 %, fel eller bilder som är minst fem minuter gamla. Vid en osäker bild visas det senaste säkra läget med tillhörande bildtid och poäng i högst fem minuter från den säkra bildens tid. Ingen ny röst skickas då. Loggen visar även den osäkra bildens tid och högsta poäng. Vid fel kontrollera loggen. Ingen bild sparas på disk.

Kör lokala tester med node --test jordfallsbron/test.mjs.
