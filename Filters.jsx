import React from 'react'
import {
  Stack, FormControl, FormLabel, Input, Wrap, WrapItem,
  Button, HStack, Switch, RangeSlider, RangeSliderTrack,
  RangeSliderFilledTrack, RangeSliderThumb
} from '@chakra-ui/react'

export default function Filters({
  start, end, setStart, setEnd,
  types, selectedTypes, setSelectedTypes,
  deviceTypes, selectedDeviceTypes, setSelectedDeviceTypes,
  regions, selectedRegions, setSelectedRegions,
  tagQuery, setTagQuery,
  minSev, maxSev, setMinSev, setMaxSev,
  showHeatmap, setShowHeatmap
}) {
  const toggle = (arr, setArr, v) =>
    setArr(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v])

  return (
    <Stack spacing={3}>
      <FormControl>
        <FormLabel>Start</FormLabel>
        <Input type="datetime-local"
          value={toLocalInputValue(start)}
          onChange={e => setStart(fromLocalInputValue(e.target.value))}
        />
      </FormControl>

      <FormControl>
        <FormLabel>End</FormLabel>
        <Input type="datetime-local"
          value={toLocalInputValue(end)}
          onChange={e => setEnd(fromLocalInputValue(e.target.value))}
        />
      </FormControl>

      <FormControl>
        <FormLabel>Severity {minSev}–{maxSev}</FormLabel>
        <RangeSlider min={1} max={5} step={1} value={[minSev, maxSev]}
          onChange={([lo, hi]) => { setMinSev(lo); setMaxSev(hi) }}>
          <RangeSliderTrack><RangeSliderFilledTrack /></RangeSliderTrack>
          <RangeSliderThumb index={0} /><RangeSliderThumb index={1} />
        </RangeSlider>
      </FormControl>

      <Facet title="Types" values={types} selected={selectedTypes}
             onToggle={v => toggle(selectedTypes, setSelectedTypes, v)} />
      <Facet title="Device Types" values={deviceTypes} selected={selectedDeviceTypes}
             onToggle={v => toggle(selectedDeviceTypes, setSelectedDeviceTypes, v)} />
      <Facet title="Regions" values={regions} selected={selectedRegions}
             onToggle={v => toggle(selectedRegions, setSelectedRegions, v)} />

      <FormControl>
        <FormLabel>Tags contains</FormLabel>
        <Input placeholder="stairwell, employee"
          value={tagQuery} onChange={e => setTagQuery(e.target.value)}
        />
      </FormControl>

      <HStack>
        <Switch isChecked={showHeatmap} onChange={e => setShowHeatmap(e.target.checked)} />
        <span>Heatmap</span>
      </HStack>

      
    </Stack>
  )
}

function Facet({ title, values = [], selected = [], onToggle }) {
  if (!values.length) return null
  return (
    <FormControl>
      <FormLabel>{title}</FormLabel>
      <Wrap>
        {values.map(v => (
          <WrapItem key={v}>
            <Button
              size="sm"
              variant={selected.includes(v) ? 'solid' : 'outline'}
              colorScheme="blue"
              onClick={() => onToggle(v)}
            >
              {v}
            </Button>
          </WrapItem>
        ))}
      </Wrap>
    </FormControl>
  )
}

function toLocalInputValue(iso) {
  const d = new Date(iso), p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth()+1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}
function fromLocalInputValue(v) { return new Date(v).toISOString() }
