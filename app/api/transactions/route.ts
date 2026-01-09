export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const clubName = searchParams.get('clubName');

  const apiKey = process.env.NEXT_PUBLIC_AIRTABLE_API_KEY;
  const baseId = process.env.NEXT_PUBLIC_AIRTABLE_BASE_ID;
  const transactionsTableId = 'tblfipE0hwpQLReut';

  if (!apiKey || !baseId) {
    return Response.json(
      { error: 'Missing Airtable configuration' },
      { status: 500 }
    );
  }

  if (!clubName) {
    return Response.json(
      { error: 'Club name is required' },
      { status: 400 }
    );
  }

  try {
    let allRecords: any[] = [];
    let offset: string | undefined;

    // Paginate through all records
    do {
      const url = new URL(
        `https://api.airtable.com/v0/${baseId}/${transactionsTableId}`
      );
      
      // Filter by club name
      url.searchParams.append('filterByFormula', `{Club Name} = "${clubName.replace(/"/g, '\\"')}"`);
      
      if (offset) {
        url.searchParams.append('offset', offset);
      }

      const response = await fetch(url.toString(), {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        return Response.json(
          { error: 'Failed to fetch transactions from Airtable' },
          { status: response.status }
        );
      }

      const data = await response.json();
      allRecords = allRecords.concat(data.records);
      offset = data.offset;
    } while (offset);

    return Response.json({ records: allRecords });
  } catch (error) {
    console.error('Airtable fetch error:', error);
    return Response.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}
