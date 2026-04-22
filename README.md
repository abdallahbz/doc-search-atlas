### Usage ###
installation:
```
git clone https://github.com/abdallahbz/doc-search-atlas.git (or download the source code)
```
Running the qdrant server:
```
cd doc-search-atlas (or open a terminal inside the folder you downloaded)
docker run -p 6333:6333 -p 6334:6334 -v qdrant_storage:/qdrant/storage qdrant/qdrant
```
Running the api:
```
cd api
(On powershell) ./venv/Scripts/activate.ps1
(On cmd) ./venv/Scripts/activate.cmd
```
Running the app
```
cd ..
npm run dev
```
