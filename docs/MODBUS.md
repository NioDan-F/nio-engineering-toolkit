# Modbus diagnostics (v0.7.0)

The Web Edition supports generating read request frames (RTU and TCP), decoding CRC-validated RTU responses, and one-shot FC03/04 RTU reads with Web Serial on supported HTTPS browsers. Select the authorized USB/RS-485 serial adapter. Match the device's baud, parity and stop bits. Register offsets are zero-based (check the manufacturer's mapping); values are raw unsigned 16-bit registers. Register meaning, signed data, scaling, multi-register floats and word order depend on the device.

Browsers cannot connect to arbitrary raw Modbus TCP sockets. Use the local Python CLI for direct Modbus TCP or RTU:
```sh
python -m pip install -e ".[modbus]"
python -m nio_toolkit.modbus tcp 192.0.2.10 --port 502 --unit 1 --function 3 --address 0 --count 2
python -m nio_toolkit.modbus rtu COM3 --baud 9600 --parity E --stopbits 1 --unit 1 --address 0 --count 2
```
The IP is a documentation-only placeholder; replace it with an authorized test device. Linux and macOS use their respective serial device paths. Read-only; no write functions, scanning or background polling. Avoid connecting a second master to a live RS-485 bus. Confirm the register map and access authorization before use. Hardware has not been tested; protocol tests use known and simulated frames.

References: [Modbus Application Protocol](https://www.modbus.org/file/secure/modbusprotocolspecification.pdf), [Web Serial API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API).
