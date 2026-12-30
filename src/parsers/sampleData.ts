import type { ParsedTaxonomyResult, TaxonNode } from '../types/taxonomy';

/**
 * Realistic healthy adult human gut microbiome dataset (100,000 reads),
 * structured with exclusive `value` per node so d3.hierarchy().sum() is exact.
 */
export const SAMPLE_GUT_MICROBIOME: TaxonNode = {
  name: 'Root',
  rank: 'Root',
  value: 0,
  totalValue: 100000,
  children: [
    {
      name: 'Bacteria',
      rank: 'Domain',
      value: 450,
      children: [
        {
          name: 'Firmicutes',
          rank: 'Phylum',
          value: 320,
          children: [
            {
              name: 'Clostridia',
              rank: 'Class',
              value: 280,
              children: [
                {
                  name: 'Oscillospirales',
                  rank: 'Order',
                  value: 190,
                  children: [
                    {
                      name: 'Ruminococcaceae',
                      rank: 'Family',
                      value: 240,
                      children: [
                        {
                          name: 'Faecalibacterium',
                          rank: 'Genus',
                          value: 310,
                          children: [
                            { name: 'Faecalibacterium prausnitzii', rank: 'Species', value: 11850 },
                            { name: 'Faecalibacterium duncaniae', rank: 'Species', value: 2140 },
                          ],
                        },
                        {
                          name: 'Ruminococcus',
                          rank: 'Genus',
                          value: 150,
                          children: [
                            { name: 'Ruminococcus bromii', rank: 'Species', value: 3820 },
                            { name: 'Ruminococcus bicirculans', rank: 'Species', value: 1640 },
                            { name: 'Ruminococcus callidus', rank: 'Species', value: 910 },
                          ],
                        },
                        {
                          name: 'Subdoligranulum',
                          rank: 'Genus',
                          value: 90,
                          children: [
                            { name: 'Subdoligranulum variabile', rank: 'Species', value: 2480 },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'Oscillospiraceae',
                      rank: 'Family',
                      value: 110,
                      children: [
                        {
                          name: 'Dysosmobacter',
                          rank: 'Genus',
                          value: 40,
                          children: [
                            { name: 'Dysosmobacter welbionis', rank: 'Species', value: 1290 },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  name: 'Lachnospirales',
                  rank: 'Order',
                  value: 210,
                  children: [
                    {
                      name: 'Lachnospiraceae',
                      rank: 'Family',
                      value: 380,
                      children: [
                        {
                          name: 'Roseburia',
                          rank: 'Genus',
                          value: 160,
                          children: [
                            { name: 'Roseburia intestinalis', rank: 'Species', value: 4450 },
                            { name: 'Roseburia inulinivorans', rank: 'Species', value: 1920 },
                            { name: 'Roseburia hominis', rank: 'Species', value: 1380 },
                          ],
                        },
                        {
                          name: 'Blautia',
                          rank: 'Genus',
                          value: 140,
                          children: [
                            { name: 'Blautia obeum', rank: 'Species', value: 3420 },
                            { name: 'Blautia wexlerae', rank: 'Species', value: 2790 },
                          ],
                        },
                        {
                          name: 'Agathobacter',
                          rank: 'Genus',
                          value: 80,
                          children: [
                            { name: 'Agathobacter rectalis', rank: 'Species', value: 3960 },
                          ],
                        },
                        {
                          name: 'Anaerostipes',
                          rank: 'Genus',
                          value: 60,
                          children: [
                            { name: 'Anaerostipes hadrus', rank: 'Species', value: 2340 },
                          ],
                        },
                        {
                          name: 'Coprococcus',
                          rank: 'Genus',
                          value: 50,
                          children: [
                            { name: 'Coprococcus eutactus', rank: 'Species', value: 1420 },
                            { name: 'Coprococcus comes', rank: 'Species', value: 1090 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'Negativicutes',
              rank: 'Class',
              value: 40,
              children: [
                {
                  name: 'Veillonellales',
                  rank: 'Order',
                  value: 20,
                  children: [
                    {
                      name: 'Veillonellaceae',
                      rank: 'Family',
                      value: 30,
                      children: [
                        {
                          name: 'Dialister',
                          rank: 'Genus',
                          value: 20,
                          children: [
                            { name: 'Dialister invisus', rank: 'Species', value: 1180 },
                          ],
                        },
                        {
                          name: 'Veillonella',
                          rank: 'Genus',
                          value: 15,
                          children: [
                            { name: 'Veillonella parvula', rank: 'Species', value: 645 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'Bacteroidota',
          rank: 'Phylum',
          value: 260,
          children: [
            {
              name: 'Bacteroidia',
              rank: 'Class',
              value: 180,
              children: [
                {
                  name: 'Bacteroidales',
                  rank: 'Order',
                  value: 210,
                  children: [
                    {
                      name: 'Bacteroidaceae',
                      rank: 'Family',
                      value: 290,
                      children: [
                        {
                          name: 'Bacteroides',
                          rank: 'Genus',
                          value: 420,
                          children: [
                            { name: 'Bacteroides vulgatus', rank: 'Species', value: 8420 },
                            { name: 'Bacteroides uniformis', rank: 'Species', value: 6380 },
                            { name: 'Bacteroides stercoris', rank: 'Species', value: 3650 },
                            { name: 'Bacteroides thetaiotaomicron', rank: 'Species', value: 2940 },
                            { name: 'Bacteroides fragilis', rank: 'Species', value: 1780 },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'Prevotellaceae',
                      rank: 'Family',
                      value: 80,
                      children: [
                        {
                          name: 'Prevotella',
                          rank: 'Genus',
                          value: 90,
                          children: [
                            { name: 'Prevotella copri', rank: 'Species', value: 3860 },
                            { name: 'Prevotella stercorea', rank: 'Species', value: 740 },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'Rikenellaceae',
                      rank: 'Family',
                      value: 60,
                      children: [
                        {
                          name: 'Alistipes',
                          rank: 'Genus',
                          value: 70,
                          children: [
                            { name: 'Alistipes putredinis', rank: 'Species', value: 2540 },
                            { name: 'Alistipes onderdonkii', rank: 'Species', value: 1480 },
                            { name: 'Alistipes shahii', rank: 'Species', value: 920 },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'Tannerellaceae',
                      rank: 'Family',
                      value: 40,
                      children: [
                        {
                          name: 'Parabacteroides',
                          rank: 'Genus',
                          value: 50,
                          children: [
                            { name: 'Parabacteroides distasonis', rank: 'Species', value: 1840 },
                            { name: 'Parabacteroides merdae', rank: 'Species', value: 1120 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'Actinobacteriota',
          rank: 'Phylum',
          value: 110,
          children: [
            {
              name: 'Actinomycetia',
              rank: 'Class',
              value: 60,
              children: [
                {
                  name: 'Bifidobacteriales',
                  rank: 'Order',
                  value: 50,
                  children: [
                    {
                      name: 'Bifidobacteriaceae',
                      rank: 'Family',
                      value: 70,
                      children: [
                        {
                          name: 'Bifidobacterium',
                          rank: 'Genus',
                          value: 140,
                          children: [
                            { name: 'Bifidobacterium longum', rank: 'Species', value: 3240 },
                            { name: 'Bifidobacterium adolescentis', rank: 'Species', value: 2180 },
                            { name: 'Bifidobacterium pseudocatenulatum', rank: 'Species', value: 1090 },
                            { name: 'Bifidobacterium breve', rank: 'Species', value: 580 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'Coriobacteriia',
              rank: 'Class',
              value: 30,
              children: [
                {
                  name: 'Coriobacteriales',
                  rank: 'Order',
                  value: 20,
                  children: [
                    {
                      name: 'Coriobacteriaceae',
                      rank: 'Family',
                      value: 20,
                      children: [
                        {
                          name: 'Collinsella',
                          rank: 'Genus',
                          value: 30,
                          children: [
                            { name: 'Collinsella aerofaciens', rank: 'Species', value: 1260 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'Proteobacteria',
          rank: 'Phylum',
          value: 70,
          children: [
            {
              name: 'Gammaproteobacteria',
              rank: 'Class',
              value: 40,
              children: [
                {
                  name: 'Enterobacterales',
                  rank: 'Order',
                  value: 30,
                  children: [
                    {
                      name: 'Enterobacteriaceae',
                      rank: 'Family',
                      value: 60,
                      children: [
                        {
                          name: 'Escherichia',
                          rank: 'Genus',
                          value: 80,
                          children: [
                            { name: 'Escherichia coli', rank: 'Species', value: 1620 },
                          ],
                        },
                        {
                          name: 'Klebsiella',
                          rank: 'Genus',
                          value: 20,
                          children: [
                            { name: 'Klebsiella pneumoniae', rank: 'Species', value: 410 },
                          ],
                        },
                      ],
                    },
                  ],
                },
                {
                  name: 'Burkholderiales',
                  rank: 'Order',
                  value: 20,
                  children: [
                    {
                      name: 'Sutterellaceae',
                      rank: 'Family',
                      value: 20,
                      children: [
                        {
                          name: 'Sutterella',
                          rank: 'Genus',
                          value: 15,
                          children: [
                            { name: 'Sutterella wadsworthensis', rank: 'Species', value: 785 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              name: 'Desulfovibrionia',
              rank: 'Class',
              value: 15,
              children: [
                {
                  name: 'Desulfovibrionales',
                  rank: 'Order',
                  value: 10,
                  children: [
                    {
                      name: 'Desulfovibrionaceae',
                      rank: 'Family',
                      value: 15,
                      children: [
                        {
                          name: 'Bilophila',
                          rank: 'Genus',
                          value: 10,
                          children: [
                            { name: 'Bilophila wadsworthia', rank: 'Species', value: 520 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          name: 'Verrucomicrobiota',
          rank: 'Phylum',
          value: 30,
          children: [
            {
              name: 'Verrucomicrobiae',
              rank: 'Class',
              value: 20,
              children: [
                {
                  name: 'Verrucomicrobiales',
                  rank: 'Order',
                  value: 15,
                  children: [
                    {
                      name: 'Akkermansiaceae',
                      rank: 'Family',
                      value: 25,
                      children: [
                        {
                          name: 'Akkermansia',
                          rank: 'Genus',
                          value: 40,
                          children: [
                            { name: 'Akkermansia muciniphila', rank: 'Species', value: 2290 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'Archaea',
      rank: 'Domain',
      value: 20,
      children: [
        {
          name: 'Methanobacteriota',
          rank: 'Phylum',
          value: 10,
          children: [
            {
              name: 'Methanobacteria',
              rank: 'Class',
              value: 10,
              children: [
                {
                  name: 'Methanobacteriales',
                  rank: 'Order',
                  value: 10,
                  children: [
                    {
                      name: 'Methanobacteriaceae',
                      rank: 'Family',
                      value: 15,
                      children: [
                        {
                          name: 'Methanobrevibacter',
                          rank: 'Genus',
                          value: 25,
                          children: [
                            { name: 'Methanobrevibacter smithii', rank: 'Species', value: 1180 },
                          ],
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: 'Unclassified',
      rank: 'Unclassified',
      value: 1620,
    },
  ],
};

function computeStats(node: TaxonNode): { total: number; count: number } {
  let total = node.value;
  let count = 1;
  if (node.children) {
    for (const child of node.children) {
      const sub = computeStats(child);
      total += sub.total;
      count += sub.count;
    }
  }
  node.totalValue = total;
  return { total, count };
}

export function getSampleDataset(): ParsedTaxonomyResult {
  // Deep clone to keep module constant pristine
  const root: TaxonNode = JSON.parse(JSON.stringify(SAMPLE_GUT_MICROBIOME));
  const { total, count } = computeStats(root);
  return {
    root,
    format: 'sample',
    unit: 'reads',
    totalAbundance: total,
    nodeCount: count,
    fileName: 'Healthy_Human_Gut_Microbiome.kreport',
  };
}
