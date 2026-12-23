const DataFlip = require('./index');

(async () => {
  const data = [
    { name: 'John', age: 30, city: 'New York' },
    { name: 'Jane', age: 25, city: 'London' }
  ];

  console.log(DataFlip.jsonToCsv(data));
  console.log(DataFlip.jsonToTxt(data));
  console.log(DataFlip.jsonToNdjson(data));
  console.log(DataFlip.csvToJson('name,note\n"Doe, John","said ""hi"""'));
  console.log(DataFlip.convert('a,b\n1,2', { to: 'tsv' }));

  const xlsx = await DataFlip.jsonToXlsx(data);
  console.log(await DataFlip.xlsxToJson(xlsx));
  console.log(await DataFlip.xlsxToCsv(xlsx));
})();
