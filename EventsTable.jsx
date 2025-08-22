import React from 'react'
import { Box, Table, Thead, Tbody, Tr, Th, Td } from '@chakra-ui/react'

export default function EventsTable({ events }) {
  if (!events?.length) return <Box p={3}>No events in view.</Box>
  return (
    <Box h="100%" overflow="auto">
      <Table size="sm">
        <Thead position="sticky" top={0} bg="white" zIndex={1}>
          <Tr>
            <Th>Time</Th><Th>Type</Th><Th>Severity</Th>
            <Th>Device</Th><Th>Dev. Type</Th><Th>Region</Th><Th>Status</Th>
            <Th>Tags</Th><Th>Lat</Th><Th>Lon</Th>
          </Tr>
        </Thead>
        <Tbody>
          {events.map(e => (
            <Tr key={e.id}>
              <Td>{new Date(e.ts).toLocaleString()}</Td>
              <Td>{e.type}</Td>
              <Td>{e.severity}</Td>
              <Td>{e.deviceId ?? '-'}</Td>
              <Td>{e.deviceType ?? '-'}</Td>
              <Td>{e.region ?? '-'}</Td>
              <Td>{e.status ?? '-'}</Td>
              <Td>{(e.tags || []).join(', ')}</Td>
              <Td>{e.lat.toFixed(5)}</Td>
              <Td>{e.lon.toFixed(5)}</Td>
            </Tr>
          ))}
        </Tbody>
      </Table>
    </Box>
  )
}
