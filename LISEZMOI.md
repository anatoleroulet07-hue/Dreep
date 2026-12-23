# Dreep : mode d'emploi

Un seul code qui sert à la fois de **site internet** et d'**application Windows**.
Aucune installation à faire, à part Node.js (que tu as déjà).

## Lancer
1. Extrais le zip (clic droit, « Extraire tout »).
2. Ouvre le dossier extrait et double-clique sur **lancer.bat**.
3. Une fenêtre noire s'ouvre et ton navigateur affiche l'application. Laisse la fenêtre noire ouverte tant que tu utilises l'application.
4. Pour arrêter : ferme la fenêtre noire.

Si Windows affiche « Windows a protégé votre ordinateur », clique sur **Informations complémentaires**, puis **Exécuter quand même**.

## L'installer comme une application Windows
Dans **Chrome** ou **Edge**, avec l'application ouverte :
- clique sur l'icône « Installer » à droite de la barre d'adresse (un petit écran avec une flèche), ou menu ⋮ puis « Diffuser, enregistrer et partager » puis **Installer la page en tant qu'application** ;
- elle s'ouvre alors dans sa propre fenêtre, avec une icône dans le menu Démarrer et la barre des tâches, sans barre d'adresse.

Pour l'instant, la fenêtre noire (le serveur) doit rester ouverte. Quand le site sera hébergé en ligne, plus besoin : les utilisateurs l'installeront directement depuis le site.

## Brancher l'IA (une seule fois, pour tous les utilisateurs)

**Option gratuite : Google Gemini**
1. Va sur https://aistudio.google.com/apikey, connecte-toi avec un compte Google et clique sur « Create API key » (ou « Créer une clé API »).
2. Copie la clé (elle commence par `AIza` ou `AQ.`).
3. Ouvre le fichier **cle-api.txt** avec le Bloc-notes, colle la clé sur une ligne, enregistre.
4. Relance **lancer.bat**.

Attention : avec l'offre gratuite de Google, les contenus envoyés (photos, messages) peuvent être utilisés par Google pour améliorer ses produits, et il y a des limites de demandes. Pense à prévenir tes utilisateurs. Pour un vrai lancement, une clé payante (Gemini ou Claude) est préférable.

**Option payante : Claude** : crée une clé sur https://console.anthropic.com (avec un peu de crédit) et colle-la de la même façon dans `cle-api.txt`.

La clé reste sur le serveur : ceux qui utilisent Dreep n'ont rien à saisir. Chaque personne est limitée à 40 demandes d'IA par jour pour ne pas épuiser le quota. Ne partage jamais le fichier de clé.
Sans clé, le « Modèle simple » du générateur d'annonces et le suivi de stock fonctionnent déjà.
