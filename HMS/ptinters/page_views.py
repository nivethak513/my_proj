from django.contrib.auth.decorators import login_required
from django.shortcuts import render


@login_required
def printers_page(request):
    return render(request, 'ptinters/printers.html', {
        'page_title': 'Printers'
    })

