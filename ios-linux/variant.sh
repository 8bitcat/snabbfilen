# Appvärdena för bygget i WSL (Pixelcity har bara en variant, men skripten tar den som argument som i Mobilfabriken).
#   . ios-linux/variant.sh [pixelcity]     sätter VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
# APPNAMN = SwiftPM-produkten (körbara filen, modulen, ~/xt/<APPNAMN>, ~/xt/ut-<APPNAMN>/<APPNAMN>.ipa).
# APPID = appens Apple ID i App Store Connect.
VARIANT=${1:-pixelcity}
case "$VARIANT" in
  pixelcity) APPNAMN=Pixelcity; BUNDLE=io.eightbitcat.pixelcity; APPID=6818844405; NAMN="Pixelcity"; SCHEMA=pixelcity ;;
  *) echo "okänd variant «$VARIANT» (pixelcity)" >&2; return 1 2>/dev/null || exit 1 ;;
esac
export VARIANT APPNAMN BUNDLE APPID NAMN SCHEMA
