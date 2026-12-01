<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{{ $title }}</title>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #f8f9fa; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
        .header h1 { margin: 0; font-size: 22px; }
        .content { background-color: #ffffff; padding: 30px; border: 1px solid #e9ecef; border-top: none; }
        .quote { background-color: #f8f9fa; border-left: 4px solid #adb5bd; padding: 10px 15px; margin: 15px 0; white-space: pre-line; }
        .button { display: inline-block; background-color: #e5322d; color: #ffffff !important; padding: 12px 24px; text-decoration: none; border-radius: 5px; margin: 20px 0; font-weight: bold; }
        .link { word-break: break-all; background-color: #f8f9fa; padding: 10px; border-radius: 5px; font-size: 13px; }
        .footer { background-color: #f8f9fa; padding: 20px; text-align: center; border-radius: 0 0 8px 8px; font-size: 13px; color: #6c757d; }
    </style>
</head>
<body>
    <div class="header"><h1>{{ $title }}</h1></div>
    <div class="content">
        @yield('body')
    </div>
    <div class="footer">Sent by ViewsMax{{ isset($agencyName) ? ' on behalf of '.$agencyName : '' }}.</div>
</body>
</html>
